export type ProviderId =
  | "openai"
  | "anthropic"
  | "google"
  | "mistral"
  | "deepseek"
  | "groq";

/** Where a model sits in its provider's own line-up. */
export type SizeClass = "flagship" | "mid" | "small";

export interface ModelPrice {
  /** Stable id used in the app and in saved reports. */
  id: string;
  /** "other" only for a model the visitor typed in themselves. */
  provider: ProviderId | "other";
  /** Display name, as the provider writes it. */
  name: string;
  size: SizeClass;
  /** USD per 1M input tokens at list price. */
  inputPerM: number;
  /** USD per 1M output tokens at list price. */
  outputPerM: number;
  /** USD per 1M cached input tokens (cache read). null = provider has no prompt caching for this model. */
  cachedInputPerM: number | null;
  /**
   * USD per 1M tokens to write the cache. null = caching is automatic and
   * misses are billed at the normal input price (OpenAI, Gemini implicit, DeepSeek).
   */
  cacheWritePerM: number | null;
  /**
   * Fraction taken off every token price for deferrable traffic.
   * null = no batch or off-peak discount we could source.
   */
  deferDiscount: number | null;
  /** How the deferral discount works, for the explanation text. */
  deferKind?: "batch-api" | "off-peak";
  preview?: boolean;
  /** Official page the prices come from (see PRICING_SOURCES.md). */
  sourceUrl: string;
  /** Date the price was checked, YYYY-MM-DD. */
  checked: string;
  note?: string;
  /** True for a model the visitor typed in with their own prices. Never recommended. */
  custom?: boolean;
}
