import type { ModelPrice } from "../pricing/types";
import type { QualityRequirement, QualityTier, TaskType } from "./types";

/**
 * Quality tiers come from one public benchmark, not from a model's size class.
 * Source, scores, rule and caveats are in MODEL_TIERS.md; this file is the code form of that page.
 *
 * Source: Artificial Analysis Intelligence Index v5.0.2 (a composite of nine hard evaluations across
 * knowledge work, coding, science and general knowledge), read from
 * https://artificialanalysis.ai/leaderboards/models on 2026-12-16.
 */
export const INDEX_CHECKED = "2026-12-16";
export const INDEX_SOURCE_URL = "https://artificialanalysis.ai/leaderboards/models";

/** Catalog model id to its published Intelligence Index score. A model not listed here is unrated. */
export const INDEX_SCORES: Readonly<Record<string, number>> = {
  "claude-fable-5-2": 65,
  "gpt-6.3-astra": 64,
  "claude-opus-5-5": 59,
  "gpt-6.2-sol": 57,
  "claude-sonnet-5-5": 55,
  "gpt-6.1-terra": 51,
  "claude-haiku-5-5": 37,
  "gpt-6-luna": 28,
  "mistral-large-4": 26,
  "deepseek-v4-pro": 23,
  "mistral-small-4": 4,
  "groq-gpt-oss-120b": 4,
};

/** Frontier = within this many index points of the best published score. */
export const FRONTIER_WITHIN_POINTS = 10;
/** Strong = within this many points of the best score (and not frontier). Below that, a rated model is efficient. Today's cut (35) sits in the 28 to 37 gap in the data. */
export const STRONG_WITHIN_POINTS = 30;

const TOP_SCORE = Math.max(...Object.values(INDEX_SCORES));

export function tierFromScore(score: number, top: number = TOP_SCORE): QualityTier {
  if (score >= top - FRONTIER_WITHIN_POINTS) return "frontier";
  if (score >= top - STRONG_WITHIN_POINTS) return "strong";
  return "efficient";
}

/** Models with no published score are never recommended. They still work as the model a visitor runs today. */
export function isRated(model: ModelPrice): boolean {
  return model.id in INDEX_SCORES;
}

/** The index measures hard problems, so for chat or tagging it is a conservative bar: it can under-claim savings, not over-claim them. */
export function tierFor(model: ModelPrice): QualityTier {
  const score = INDEX_SCORES[model.id];
  return score === undefined ? "efficient" : tierFromScore(score);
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
  if (!isRated(model)) return false;
  return TIER_RANK[tierFor(model)] >= TIER_RANK[minimumTier(task, quality)];
}
