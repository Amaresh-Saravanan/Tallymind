import { matchModel } from "../usage/aggregate";
import { getModel } from "../pricing/catalog";

export interface TokenUsage {
  /** All input tokens, including cache reads and writes. */
  inputTokens: number;
  /** Input tokens served from the cache (billed at the cached rate). */
  cachedTokens: number;
  /** Input tokens written to the cache (Anthropic only; billed at the cache-write rate). */
  cacheWriteTokens: number;
  outputTokens: number;
}

export const EMPTY_USAGE: TokenUsage = { inputTokens: 0, cachedTokens: 0, cacheWriteTokens: 0, outputTokens: 0 };

/**
 * Cost of one request in micro-dollars. Price is USD per million tokens, so
 * tokens x price-per-million is already in millionths of a dollar.
 * Returns null for a model that is not in the price catalog: unknown cost is shown as unknown, never zero.
 */
export function requestCostMicros(providerModelName: string, usage: TokenUsage): number | null {
  const id = matchModel(providerModelName);
  if (!id) return null;
  const m = getModel(id);
  const cached = Math.min(usage.cachedTokens, usage.inputTokens);
  const written = Math.min(usage.cacheWriteTokens, usage.inputTokens - cached);
  const plain = usage.inputTokens - cached - written;
  const cachedPrice = m.cachedInputPerM ?? m.inputPerM;
  const writePrice = m.cacheWritePerM ?? m.inputPerM;
  return Math.round(plain * m.inputPerM + cached * cachedPrice + written * writePrice + usage.outputTokens * m.outputPerM);
}
