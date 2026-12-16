import { z } from "zod";
import { checkLimit, clientIp, type LimitRule } from "./security/ratelimit";
import { pgRateStore } from "./db/stores";

export function json(data: unknown, status = 200, headers?: HeadersInit): Response {
  return Response.json(data, { status, headers });
}

export function fail(status: number, code: string, message: string, headers?: HeadersInit): Response {
  return json({ error: { code, message } }, status, headers);
}

/** Reads a JSON body with a hard byte cap. Returns a Response on failure so routes can `return` it. */
export async function readJson<T extends z.ZodType>(
  request: Request,
  schema: T,
  maxBytes = 256 * 1024,
): Promise<z.infer<T> | Response> {
  const declared = Number(request.headers.get("content-length") ?? 0);
  if (declared > maxBytes) return fail(413, "too_large", "Request body is too large.");
  const text = await request.text();
  if (text.length > maxBytes) return fail(413, "too_large", "Request body is too large.");
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return fail(400, "bad_json", "Body must be valid JSON.");
  }
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    return fail(400, "invalid", parsed.error.issues.map((i) => `${i.path.join(".") || "body"}: ${i.message}`).join("; "));
  }
  return parsed.data;
}

/** Returns a 429 Response when the caller is over the limit, otherwise null. */
export async function limited(request: Request, rule: LimitRule, identity?: string): Promise<Response | null> {
  const result = await checkLimit(pgRateStore, rule, identity ?? clientIp(request.headers));
  if (result.allowed) return null;
  return fail(429, "rate_limited", `Too many requests. Try again in ${result.retryAfterSeconds} seconds.`, {
    "Retry-After": String(result.retryAfterSeconds),
  });
}

export function appUrl(): string {
  return (process.env.APP_URL ?? "http://localhost:3000").replace(/\/$/, "");
}

export const emailSchema = z.string().trim().toLowerCase().email().max(254);
