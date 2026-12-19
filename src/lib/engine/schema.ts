import { z } from "zod";
import { MODELS } from "../pricing/catalog";
import { QUALITY_REQUIREMENTS, TASK_TYPES } from "./types";

export const catalogModelIds = MODELS.map((m) => m.id) as [string, ...string[]];
const providerIds = ["openai", "anthropic", "google", "mistral", "deepseek", "groq", "other"] as const;

/** A model the visitor typed in, with the prices they pay per 1M tokens. */
export const customModelSchema = z.object({
  name: z.string().trim().min(1).max(60),
  provider: z.enum(providerIds),
  inputPerM: z.number().min(0).max(1000),
  outputPerM: z.number().min(0).max(1000),
});

/** Upper bounds for the numeric fields, shared by the form and the API so both reject the same values. */
export const LINE_LIMITS = {
  requestsPerMonth: 10_000_000_000,
  avgInputTokens: 2_000_000,
  avgOutputTokens: 400_000,
} as const;

/** One workload line. Used for the manual form, saved reports, and to validate LLM intake output. */
export const workloadLineSchema = z.object({
  id: z.string().min(1).max(64),
  label: z.string().max(80).optional(),
  modelId: z.enum([...catalogModelIds, "custom"] as [string, ...string[]]),
  custom: customModelSchema.optional(),
  requestsPerMonth: z.number().int().min(1).max(LINE_LIMITS.requestsPerMonth),
  avgInputTokens: z.number().int().min(1).max(LINE_LIMITS.avgInputTokens),
  avgOutputTokens: z.number().int().min(1).max(LINE_LIMITS.avgOutputTokens),
  task: z.enum(TASK_TYPES),
  quality: z.enum(QUALITY_REQUIREMENTS),
  cachedPrefixShare: z.number().min(0).max(1),
  deferrableShare: z.number().min(0).max(1),
});

/** A line that picks "custom" has to say which model and what it costs. */
export const checkedLineSchema = workloadLineSchema.refine((l) => l.modelId !== "custom" || l.custom !== undefined, {
  message: "Add the name and prices of your own model.",
  path: ["custom"],
});

export const workloadSchema = z.array(checkedLineSchema).min(1).max(20);
