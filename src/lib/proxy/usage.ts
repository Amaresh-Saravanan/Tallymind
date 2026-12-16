import { EMPTY_USAGE, type TokenUsage } from "./cost";

type Json = Record<string, unknown>;
const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) && v >= 0 ? Math.round(v) : 0);
const obj = (v: unknown): Json => (v && typeof v === "object" ? (v as Json) : {});

/** OpenAI usage: chat completions use prompt/completion_tokens, the Responses API uses input/output_tokens. */
export function openAiUsage(usage: unknown): TokenUsage | null {
  const u = obj(usage);
  if (!("prompt_tokens" in u) && !("input_tokens" in u)) return null;
  const details = obj(u.prompt_tokens_details ?? u.input_tokens_details);
  return {
    inputTokens: num(u.prompt_tokens ?? u.input_tokens),
    cachedTokens: num(details.cached_tokens),
    cacheWriteTokens: 0,
    outputTokens: num(u.completion_tokens ?? u.output_tokens),
  };
}

/** Anthropic usage: input_tokens excludes cache reads and writes, which are reported separately. */
export function anthropicUsage(usage: unknown): TokenUsage | null {
  const u = obj(usage);
  if (!("input_tokens" in u) && !("output_tokens" in u)) return null;
  const read = num(u.cache_read_input_tokens);
  const write = num(u.cache_creation_input_tokens);
  return { inputTokens: num(u.input_tokens) + read + write, cachedTokens: read, cacheWriteTokens: write, outputTokens: num(u.output_tokens) };
}

export type ProxyProvider = "openai" | "anthropic";

/** Reads token usage and the model name from a complete (non-streamed) response body. */
export function usageFromBody(provider: ProxyProvider, body: unknown): { model: string | null; usage: TokenUsage } {
  const b = obj(body);
  const raw = provider === "openai" ? (b.usage ?? obj(b.response).usage) : b.usage;
  const usage = (provider === "openai" ? openAiUsage(raw) : anthropicUsage(raw)) ?? EMPTY_USAGE;
  return { model: typeof b.model === "string" ? b.model : null, usage };
}

/**
 * Reads usage out of a server-sent-event stream as it passes through, without keeping the text.
 * Only the parsed numbers and the model name are retained; partial lines are held until complete.
 */
export class StreamUsage {
  private tail = "";
  model: string | null = null;
  private usage: TokenUsage | null = null;

  constructor(private provider: ProxyProvider) {}

  push(text: string): void {
    const lines = (this.tail + text).split(/\r?\n/);
    this.tail = lines.pop() ?? "";
    for (const line of lines) this.line(line);
  }

  private line(line: string): void {
    if (!line.startsWith("data:")) return;
    const data = line.slice(5).trim();
    if (!data || data === "[DONE]") return;
    let ev: Json;
    try { ev = JSON.parse(data); } catch { return; }

    if (this.provider === "openai") {
      const resp = obj(ev.response);
      if (typeof ev.model === "string") this.model = ev.model;
      else if (typeof resp.model === "string") this.model = resp.model;
      const u = openAiUsage(ev.usage ?? resp.usage);
      if (u) this.usage = u; // the last chunk carries the totals
      return;
    }
    // Anthropic: message_start has input-side usage; message_delta carries the final output count.
    if (ev.type === "message_start") {
      const msg = obj(ev.message);
      if (typeof msg.model === "string") this.model = msg.model;
      const u = anthropicUsage(msg.usage);
      if (u) this.usage = u;
    } else if (ev.type === "message_delta") {
      const d = obj(ev.usage);
      const base = this.usage ?? EMPTY_USAGE;
      const read = "cache_read_input_tokens" in d ? num(d.cache_read_input_tokens) : base.cachedTokens;
      const write = "cache_creation_input_tokens" in d ? num(d.cache_creation_input_tokens) : base.cacheWriteTokens;
      const uncached = "input_tokens" in d ? num(d.input_tokens) : base.inputTokens - base.cachedTokens - base.cacheWriteTokens;
      this.usage = { inputTokens: uncached + read + write, cachedTokens: read, cacheWriteTokens: write, outputTokens: "output_tokens" in d ? num(d.output_tokens) : base.outputTokens };
    }
  }

  finish(): { model: string | null; usage: TokenUsage; complete: boolean } {
    if (this.tail) { this.line(this.tail); this.tail = ""; }
    return { model: this.model, usage: this.usage ?? EMPTY_USAGE, complete: this.usage !== null };
  }
}
