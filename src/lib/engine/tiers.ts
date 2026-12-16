import type { ModelPrice } from "../pricing/types";
import type { QualityRequirement, QualityTier, TaskType } from "./types";

/**
 * Quality tier of a model for a task type.
 * Starting point: the provider's own size class (flagship / mid / small).
 * Per-task overrides, each backed by a public benchmark or provider doc, go in
 * TIER_OVERRIDES and in MODEL_TIERS.md. Until a placement has a source it uses the default.
 */
const DEFAULT_TIER: Record<ModelPrice["size"], QualityTier> = {
  flagship: "frontier",
  mid: "strong",
  small: "efficient",
};

export const TIER_OVERRIDES: Partial<Record<string, Partial<Record<TaskType, QualityTier>>>> = {};

export function tierFor(model: ModelPrice, task: TaskType): QualityTier {
  return TIER_OVERRIDES[model.id]?.[task] ?? DEFAULT_TIER[model.size];
}

const TIER_RANK: Record<QualityTier, number> = { efficient: 0, strong: 1, frontier: 2 };

/** Lowest tier that satisfies a requirement for a task. Code and agentic work never drop below "strong". */
export function minimumTier(task: TaskType, quality: QualityRequirement): QualityTier {
  if (quality === "frontier") return "frontier";
  if (quality === "good-enough") return "strong";
  return task === "code" || task === "agentic" ? "strong" : "efficient";
}

export function meetsRequirement(
  model: ModelPrice,
  task: TaskType,
  quality: QualityRequirement,
): boolean {
  return TIER_RANK[tierFor(model, task)] >= TIER_RANK[minimumTier(task, quality)];
}
