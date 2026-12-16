import { after } from "next/server";
import { and, eq, isNull } from "drizzle-orm";
import { db, tables } from "../db";
import { fail } from "../http";
import { checkLimit, LIMITS } from "../security/ratelimit";
import { pgRateStore } from "../db/stores";
import { sha256 } from "../security/crypto";
import { requestCostMicros, type TokenUsage } from "./cost";
import { applyRouting, estimateInputTokens, routingRuleSchema } from "./routing";
import { anthropicBase, openAiBase } from "../upstream";
import { StreamUsage, usageFromBody, type ProxyProvider } from "./usage";

export const PROXY_KEY_HEADER = "x-tallymind-key";
const MAX_BODY_BYTES = 4 * 1024 * 1024;

const upstreamBase = (p: ProxyProvider) => (p === "openai" ? openAiBase() : anthropicBase()) + "/";

/** Only endpoints whose usage we can read are proxied. */
const ALLOWED: Record<ProxyProvider, readonly string[]> = {
  openai: ["chat/completions", "responses"],
  anthropic: ["messages"],
};

/** Request headers passed to the provider. The Tallymind key, cookies and host are never forwarded. */
const FORWARD = ["content-type", "accept", "authorization", "x-api-key", "anthropic-version", "anthropic-beta", "openai-organization", "openai-project"];
/** Response headers passed back. Encoding and length are dropped because fetch already decoded the body. */
const RETURN = ["content-type", "cache-control", "retry-after", "x-request-id", "request-id", "openai-processing-ms", "anthropic-ratelimit-requests-remaining"];

interface LogEntry {
  proxyKeyId: string;
  provider: ProxyProvider;
  model: string;
  routedFrom: string | null;
  usage: TokenUsage;
  latencyMs: number;
  status: number;
}

/** Writes one row of numbers. There is deliberately no field that could hold prompt or response text. */
async function record(e: LogEntry): Promise<void> {
  try {
    await db().insert(tables.proxyRequests).values({
      proxyKeyId: e.proxyKeyId,
      provider: e.provider,
      model: e.model,
      routedFrom: e.routedFrom,
      inputTokens: e.usage.inputTokens,
      cachedTokens: e.usage.cachedTokens,
      outputTokens: e.usage.outputTokens,
      latencyMs: e.latencyMs,
      costMicros: requestCostMicros(e.model, e.usage),
      status: e.status,
    });
  } catch (err) {
    console.warn("proxy log failed", (err as Error).message);
  }
}

export async function handleProxy(request: Request, provider: ProxyProvider, path: string[]): Promise<Response> {
  const started = Date.now();
  const endpoint = path.join("/");
  if (!ALLOWED[provider].includes(endpoint)) {
    return fail(404, "unsupported_endpoint", `Tallymind proxies ${ALLOWED[provider].join(", ")} for ${provider}.`);
  }
  if (request.method !== "POST") return fail(405, "method", "Use POST.");

  const proxyKey = request.headers.get(PROXY_KEY_HEADER);
  if (!proxyKey) return fail(401, "missing_proxy_key", `Send your Tallymind key in the ${PROXY_KEY_HEADER} header.`);
  const [keyRow] = await db()
    .select()
    .from(tables.proxyKeys)
    .where(and(eq(tables.proxyKeys.keyHash, sha256(proxyKey)), isNull(tables.proxyKeys.revokedAt)))
    .limit(1);
  if (!keyRow) return fail(401, "bad_proxy_key", "Unknown or revoked Tallymind key.");

  const limit = await checkLimit(pgRateStore, LIMITS.proxy, keyRow.id);
  if (!limit.allowed) {
    return fail(429, "rate_limited", "Proxy rate limit reached.", { "Retry-After": String(limit.retryAfterSeconds) });
  }

  // The caller's own provider key must be on the request; it is forwarded and never stored.
  const providerAuth = provider === "openai" ? request.headers.get("authorization") : request.headers.get("x-api-key");
  if (!providerAuth) return fail(401, "missing_provider_key", "Send your own provider key as you would to the provider directly.");

  const declared = Number(request.headers.get("content-length") ?? 0);
  if (declared > MAX_BODY_BYTES) return fail(413, "too_large", "Request body is too large.");
  const raw = await request.text();
  if (raw.length > MAX_BODY_BYTES) return fail(413, "too_large", "Request body is too large.");
  let body: Record<string, unknown>;
  try {
    body = JSON.parse(raw);
  } catch {
    return fail(400, "bad_json", "Body must be JSON.");
  }
  const requested = typeof body.model === "string" ? body.model : null;
  if (!requested) return fail(400, "no_model", "The request has no model.");

  const rule = routingRuleSchema.safeParse(keyRow.routingRule);
  const decision = applyRouting(rule.success ? rule.data : null, provider, requested, estimateInputTokens(body));
  body.model = decision.model;

  const streaming = body.stream === true;
  // Streamed OpenAI chat calls only report tokens when asked to; without this the cost would be unknown.
  if (provider === "openai" && streaming && endpoint === "chat/completions") {
    body.stream_options = { ...(body.stream_options as object | undefined), include_usage: true };
  }

  const headers = new Headers();
  for (const name of FORWARD) {
    const v = request.headers.get(name);
    if (v) headers.set(name, v);
  }
  headers.set("content-type", "application/json");

  let upstream: Response;
  try {
    upstream = await fetch(upstreamBase(provider) + endpoint, { method: "POST", headers, body: JSON.stringify(body), signal: AbortSignal.timeout(280_000) });
  } catch {
    after(() => record({ proxyKeyId: keyRow.id, provider, model: decision.model, routedFrom: decision.routedFrom, usage: { inputTokens: 0, cachedTokens: 0, cacheWriteTokens: 0, outputTokens: 0 }, latencyMs: Date.now() - started, status: 502 }));
    return fail(502, "upstream_unreachable", "Could not reach the provider.");
  }

  const out = new Headers();
  for (const name of RETURN) {
    const v = upstream.headers.get(name);
    if (v) out.set(name, v);
  }
  const log = (usage: TokenUsage, model: string | null) =>
    record({ proxyKeyId: keyRow.id, provider, model: model ?? decision.model, routedFrom: decision.routedFrom, usage, latencyMs: Date.now() - started, status: upstream.status });

  const isStream = streaming && upstream.ok && upstream.body;
  if (isStream) {
    const [toCaller, toMeter] = upstream.body!.tee();
    after(async () => {
      const meter = new StreamUsage(provider);
      const decoder = new TextDecoder();
      const reader = toMeter.getReader();
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        meter.push(decoder.decode(value, { stream: true }));
      }
      const r = meter.finish();
      await log(r.usage, r.model);
    });
    return new Response(toCaller, { status: upstream.status, headers: out });
  }

  const text = await upstream.text();
  after(async () => {
    let parsed: unknown = null;
    try { parsed = JSON.parse(text); } catch { /* error pages: log status only */ }
    const r = usageFromBody(provider, parsed);
    await log(r.usage, r.model);
  });
  return new Response(text, { status: upstream.status, headers: out });
}
