import { z } from "zod";
import { MODELS } from "../pricing/catalog";
import { QUALITY_REQUIREMENTS, TASK_TYPES } from "./types";

const modelIds = MODELS.map((m) => m.id) as [string, ...string[]];

/** One workload line. Used for the manual form, saved reports, and to validate LLM intake output. */
export const workloadLineSchema = z.object({
  id: z.string().min(1).max(64),
  label: z.string().max(80).optional(),
  modelId: z.enum(modelIds),
  requestsPerMonth: z.number().int().min(1).max(10_000_000_000),
  avgInputTokens: z.number().int().min(1).max(2_000_000),
  avgOutputTokens: z.number().int().min(1).max(400_000),
  task: z.enum(TASK_TYPES),
  quality: z.enum(QUALITY_REQUIREMENTS),
  cachedPrefixShare: z.number().min(0).max(1),
  deferrableShare: z.number().min(0).max(1),
});

export const workloadSchema = z.array(workloadLineSchema).min(1).max(20);
