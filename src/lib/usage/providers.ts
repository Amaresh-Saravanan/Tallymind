import type { UsageRow } from "./aggregate";
import { anthropicBase, openAiBase } from "../upstream";

export type UsageProvider = "openai" | "anthropic";

export class KeyRejectedError extends Error {
  constructor(public status: number) {
    super(`Provider rejected the key (${status})`);
  }
}

const iso = (ms: number) => new Date(ms).toISOString();
const dayOf = (secondsOrIso: number | string) =>
  (typeof secondsOrIso === "number" ? new Date(secondsOrIso * 1000) : new Date(secondsOrIso)).toISOString().slice(0, 10);

interface OpenAiPage {
  data?: { start_time: number; results?: Record<string, unknown>[] }[];
  has_more?: boolean;
  next_page?: string | null;
}

/** OpenAI Usage API, /v1/organization/usage/completions, one bucket per day grouped by model. */
export function parseOpenAiUsage(page: OpenAiPage): UsageRow[] {
  const rows: UsageRow[] = [];
  for (const bucket of page.data ?? []) {
    for (const r of bucket.results ?? []) {
      if (typeof r.model !== "string") continue; // ungrouped totals carry no model
      rows.push({
        day: dayOf(bucket.start_time),
        model: r.model,
        requests: Number(r.num_model_requests ?? 0),
        inputTokens: Number(r.input_tokens ?? 0),
        cachedTokens: Number(r.input_cached_tokens ?? 0),
        outputTokens: Number(r.output_tokens ?? 0),
      });
    }
  }
  return rows;
}

interface AnthropicPage {
  data?: { starting_at: string; results?: Record<string, unknown>[] }[];
  has_more?: boolean;
  next_page?: string | null;
}

/**
 * Anthropic Usage & Cost Admin API, /v1/organizations/usage_report/messages. It reports token
 * counts but not request counts, so `requests` stays null and the UI asks the visitor for it.
 */
export function parseAnthropicUsage(page: AnthropicPage): UsageRow[] {
  const rows: UsageRow[] = [];
  for (const bucket of page.data ?? []) {
    for (const r of bucket.results ?? []) {
      if (typeof r.model !== "string") continue;
      const cacheCreation = r.cache_creation as Record<string, number> | undefined;
      const written = cacheCreation
        ? Object.values(cacheCreation).reduce((t, n) => t + Number(n ?? 0), 0)
        : Number(r.cache_creation_input_tokens ?? 0);
      const read = Number(r.cache_read_input_tokens ?? 0);
      rows.push({
        day: dayOf(bucket.starting_at),
        model: r.model,
        requests: null,
        inputTokens: Number(r.uncached_input_tokens ?? 0) + read + written,
        cachedTokens: read,
        outputTokens: Number(r.output_tokens ?? 0),
      });
    }
  }
  return rows;
}

function requestFor(provider: UsageProvider, key: string, fromMs: number, toMs: number, page?: string): { url: string; headers: Record<string, string> } {
  if (provider === "openai") {
    const q = new URLSearchParams({
      start_time: String(Math.floor(fromMs / 1000)),
      end_time: String(Math.floor(toMs / 1000)),
      bucket_width: "1d",
      limit: "31",
    });
    q.append("group_by", "model");
    if (page) q.set("page", page);
    return { url: `${openAiBase()}/organization/usage/completions?${q}`, headers: { authorization: `Bearer ${key}` } };
  }
  const q = new URLSearchParams({ starting_at: iso(fromMs), ending_at: iso(toMs), bucket_width: "1d", limit: "31" });
  q.append("group_by[]", "model");
  if (page) q.set("page", page);
  return {
    url: `${anthropicBase()}/organizations/usage_report/messages?${q}`,
    headers: { "x-api-key": key, "anthropic-version": "2023-06-01" },
  };
}

const MAX_PAGES = 10;

/** Pulls usage between two instants. Throws KeyRejectedError on 401/403 so the caller can mark the key invalid. */
export async function fetchUsage(
  provider: UsageProvider,
  key: string,
  fromMs: number,
  toMs: number,
  fetchImpl: typeof fetch = fetch,
): Promise<UsageRow[]> {
  const rows: UsageRow[] = [];
  let page: string | undefined;
  for (let i = 0; i < MAX_PAGES; i++) {
    const { url, headers } = requestFor(provider, key, fromMs, toMs, page);
    const res = await fetchImpl(url, { headers, signal: AbortSignal.timeout(20_000) });
    if (res.status === 401 || res.status === 403) throw new KeyRejectedError(res.status);
    if (!res.ok) throw new Error(`${provider} usage API returned ${res.status}`);
    const body = await res.json();
    rows.push(...(provider === "openai" ? parseOpenAiUsage(body) : parseAnthropicUsage(body)));
    if (!body.has_more || !body.next_page) break;
    page = body.next_page;
  }
  return rows;
}

/** Cheap check used when a key is saved: one day of usage. A rejected key throws. */
export async function testKey(provider: UsageProvider, key: string, fetchImpl: typeof fetch = fetch, now = Date.now()) {
  await fetchUsage(provider, key, now - 2 * 86_400_000, now, fetchImpl);
}

/** Admin keys have recognisable prefixes; checking them catches pasting the wrong key before any network call. */
export function looksLikeAdminKey(provider: UsageProvider, key: string): boolean {
  return provider === "openai" ? /^sk-[A-Za-z0-9_-]{20,}$/.test(key) : /^sk-ant-admin[A-Za-z0-9_-]{10,}$/.test(key);
}
