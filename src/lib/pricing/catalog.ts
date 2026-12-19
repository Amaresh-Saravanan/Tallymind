import type { ModelPrice, ProviderId } from "./types";

/**
 * Every price here is copied from the provider's official pricing page on the
 * date in `checked`. PRICING_SOURCES.md lists the same numbers with links.
 * Peak / standard prices are used as list price; discounts are modelled as levers.
 */
const CHECKED = "2026-12-16";

const OPENAI = "https://developers.openai.com/api/docs/pricing";
const ANTHROPIC = "https://platform.claude.com/docs/en/about-claude/pricing";
const GOOGLE = "https://ai.google.dev/gemini-api/docs/pricing";
const MISTRAL = "https://docs.mistral.ai/inference/pricing";
const DEEPSEEK = "https://api-docs.deepseek.com/quick_start/pricing/";
const GROQ = "https://console.groq.com/docs/models";

export const MODELS: readonly ModelPrice[] = [
  // OpenAI: cached input is automatic (no write premium); Batch API is 50% off.
  { id: "gpt-6.3-astra", provider: "openai", name: "GPT-6.3 Astra", size: "flagship", inputPerM: 8, outputPerM: 40, cachedInputPerM: 0.4, cacheWritePerM: null, deferDiscount: 0.5, deferKind: "batch-api", sourceUrl: OPENAI, checked: CHECKED },
  { id: "gpt-6.2-sol", provider: "openai", name: "GPT-6.2 Sol", size: "flagship", inputPerM: 2, outputPerM: 10, cachedInputPerM: 0.1, cacheWritePerM: null, deferDiscount: 0.5, deferKind: "batch-api", sourceUrl: OPENAI, checked: CHECKED },
  { id: "gpt-6.1-terra", provider: "openai", name: "GPT-6.1 Terra", size: "mid", inputPerM: 1, outputPerM: 5, cachedInputPerM: 0.05, cacheWritePerM: null, deferDiscount: 0.5, deferKind: "batch-api", sourceUrl: OPENAI, checked: CHECKED },
  { id: "gpt-6-luna", provider: "openai", name: "GPT-6 Luna", size: "small", inputPerM: 0.1, outputPerM: 0.5, cachedInputPerM: 0.01, cacheWritePerM: null, deferDiscount: 0.5, deferKind: "batch-api", sourceUrl: OPENAI, checked: CHECKED },

  // Anthropic: 5-minute cache write is 1.25x input; Batch API is 50% off.
  { id: "claude-fable-5-2", provider: "anthropic", name: "Claude Fable 5.2", size: "flagship", inputPerM: 8, outputPerM: 40, cachedInputPerM: 0.2, cacheWritePerM: 10, deferDiscount: 0.5, deferKind: "batch-api", sourceUrl: ANTHROPIC, checked: CHECKED },
  { id: "claude-opus-5-5", provider: "anthropic", name: "Claude Opus 5.5", size: "flagship", inputPerM: 4, outputPerM: 20, cachedInputPerM: 0.2, cacheWritePerM: 5, deferDiscount: 0.5, deferKind: "batch-api", sourceUrl: ANTHROPIC, checked: CHECKED },
  { id: "claude-sonnet-5-5", provider: "anthropic", name: "Claude Sonnet 5.5", size: "mid", inputPerM: 2, outputPerM: 10, cachedInputPerM: 0.1, cacheWritePerM: 2.5, deferDiscount: 0.5, deferKind: "batch-api", sourceUrl: ANTHROPIC, checked: CHECKED },
  { id: "claude-haiku-5-5", provider: "anthropic", name: "Claude Haiku 5.5", size: "small", inputPerM: 0.1, outputPerM: 0.5, cachedInputPerM: 0.01, cacheWritePerM: 0.125, deferDiscount: 0.5, deferKind: "batch-api", sourceUrl: ANTHROPIC, checked: CHECKED, note: "Prices for prompts up to 100K tokens; longer prompts cost 5x." },

  // Google: implicit caching billed at the context-caching rate with no storage fee; Batch is 50% off.
  { id: "gemini-3.1-pro-preview", provider: "google", name: "Gemini 3.1 Pro (preview)", size: "flagship", inputPerM: 2, outputPerM: 12, cachedInputPerM: 0.2, cacheWritePerM: null, deferDiscount: 0.5, deferKind: "batch-api", preview: true, sourceUrl: GOOGLE, checked: CHECKED, note: "Prices for prompts up to 200K tokens." },
  { id: "gemini-3.5-flash", provider: "google", name: "Gemini 3.5 Flash", size: "mid", inputPerM: 1.5, outputPerM: 9, cachedInputPerM: 0.15, cacheWritePerM: null, deferDiscount: 0.5, deferKind: "batch-api", sourceUrl: GOOGLE, checked: CHECKED },
  { id: "gemini-3.1-flash-lite", provider: "google", name: "Gemini 3.1 Flash-Lite", size: "small", inputPerM: 0.25, outputPerM: 1.5, cachedInputPerM: 0.025, cacheWritePerM: null, deferDiscount: 0.5, deferKind: "batch-api", sourceUrl: GOOGLE, checked: CHECKED },

  // Mistral: cached input listed only for Large 4; no batch discount shown on the page.
  { id: "mistral-large-4", provider: "mistral", name: "Mistral Large 4", size: "flagship", inputPerM: 0.7, outputPerM: 2.1, cachedInputPerM: 0.07, cacheWritePerM: null, deferDiscount: null, sourceUrl: MISTRAL, checked: CHECKED },
  { id: "mistral-small-4", provider: "mistral", name: "Mistral Small 4", size: "mid", inputPerM: 0.15, outputPerM: 0.6, cachedInputPerM: null, cacheWritePerM: null, deferDiscount: null, sourceUrl: MISTRAL, checked: CHECKED },
  { id: "ministral-3-3b", provider: "mistral", name: "Ministral 3 (3B)", size: "small", inputPerM: 0.1, outputPerM: 0.1, cachedInputPerM: null, cacheWritePerM: null, deferDiscount: null, sourceUrl: MISTRAL, checked: CHECKED },

  // DeepSeek: peak price as list price; off-peak hours are 50% off; cache hits are automatic.
  { id: "deepseek-v4-pro", provider: "deepseek", name: "DeepSeek V4 Pro", size: "flagship", inputPerM: 1.32, outputPerM: 3.96, cachedInputPerM: 0.044, cacheWritePerM: null, deferDiscount: 0.5, deferKind: "off-peak", sourceUrl: DEEPSEEK, checked: CHECKED },
  { id: "deepseek-flash", provider: "deepseek", name: "DeepSeek Flash", size: "small", inputPerM: 0.3, outputPerM: 1.2, cachedInputPerM: 0.006, cacheWritePerM: null, deferDiscount: 0.5, deferKind: "off-peak", sourceUrl: DEEPSEEK, checked: CHECKED },

  // Groq (open-weight gpt-oss models): no caching or batch discount listed on the source page.
  { id: "groq-gpt-oss-120b", provider: "groq", name: "gpt-oss-120b on Groq", size: "flagship", inputPerM: 0.33, outputPerM: 0.71, cachedInputPerM: null, cacheWritePerM: null, deferDiscount: null, sourceUrl: GROQ, checked: CHECKED },
  { id: "groq-gpt-oss-20b", provider: "groq", name: "gpt-oss-20b on Groq", size: "small", inputPerM: 0.17, outputPerM: 0.36, cachedInputPerM: null, cacheWritePerM: null, deferDiscount: null, sourceUrl: GROQ, checked: CHECKED },
];

export const PROVIDER_NAMES: Record<ProviderId, string> = {
  openai: "OpenAI",
  anthropic: "Anthropic",
  google: "Google Gemini",
  mistral: "Mistral",
  deepseek: "DeepSeek",
  groq: "Groq (open-weight)",
};

const BY_ID = new Map(MODELS.map((m) => [m.id, m]));

export function getModel(id: string): ModelPrice {
  const model = BY_ID.get(id);
  if (!model) throw new Error(`Unknown model id: ${id}`);
  return model;
}

/** The model a workload line runs today: a catalog model, or the one the visitor typed in. */
export function modelForLine(line: {
  modelId: string;
  custom?: { name: string; provider: ProviderId | "other"; inputPerM: number; outputPerM: number };
}): ModelPrice {
  if (line.modelId === "custom" && line.custom) {
    const c = line.custom;
    return {
      id: "custom",
      provider: c.provider,
      name: c.name.trim() || "Your own model",
      size: "mid",
      inputPerM: c.inputPerM,
      outputPerM: c.outputPerM,
      cachedInputPerM: null,
      cacheWritePerM: null,
      deferDiscount: null,
      sourceUrl: "",
      checked: "",
      custom: true,
      note: "Prices you entered.",
    };
  }
  return getModel(line.modelId);
}
