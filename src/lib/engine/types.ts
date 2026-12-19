import type { ModelPrice, ProviderId } from "../pricing/types";

export const TASK_TYPES = [
  "chat",
  "classification",
  "summarisation",
  "code",
  "rag",
  "agentic",
] as const;
export type TaskType = (typeof TASK_TYPES)[number];

export const QUALITY_REQUIREMENTS = ["frontier", "good-enough", "cheapest"] as const;
export type QualityRequirement = (typeof QUALITY_REQUIREMENTS)[number];

export type QualityTier = "frontier" | "strong" | "efficient";

/** A model the visitor typed in, with the prices they pay. */
export interface CustomModel {
  name: string;
  provider: ProviderId | "other";
  /** USD per 1M input tokens. */
  inputPerM: number;
  /** USD per 1M output tokens. */
  outputPerM: number;
}

export const CUSTOM_MODEL_ID = "custom";

export interface WorkloadLine {
  id: string;
  label?: string;
  /** A catalog model id, or CUSTOM_MODEL_ID with `custom` set. */
  modelId: string;
  custom?: CustomModel;
  requestsPerMonth: number;
  avgInputTokens: number;
  avgOutputTokens: number;
  task: TaskType;
  quality: QualityRequirement;
  /** 0..1 share of input tokens that is a repeated prefix (system prompt, shared context). */
  cachedPrefixShare: number;
  /** 0..1 share of requests that can wait up to 24 hours. */
  deferrableShare: number;
}

export type LeverName = "downgrade" | "routing" | "caching" | "batch" | "commitment";

export interface LeverStep {
  lever: LeverName;
  /** Monthly cost after this lever is applied on top of every earlier lever. */
  costAfter: number;
  /** Monthly saving this lever adds, measured against the step before it. */
  saving: number;
  note: string;
}

export interface ModelOption {
  model: ModelPrice;
  tier: QualityTier;
  /** Monthly cost on this model with routing, caching and batch applied (no Meterline discount). */
  optimisedMonthly: number;
  tradeOff: string;
}

export interface LineResult {
  line: WorkloadLine;
  current: ModelPrice;
  recommended: ModelPrice;
  currentMonthly: number;
  optimisedMonthly: number;
  withCommitmentMonthly: number;
  steps: LeverStep[];
  topOptions: ModelOption[];
  reason: string;
}

export type SavingsBand = "high" | "medium" | "low";

export interface Report {
  lines: LineResult[];
  currentMonthly: number;
  optimisedMonthly: number;
  withCommitmentMonthly: number;
  monthlySaving: number;
  annualSaving: number;
  byLever: Record<LeverName, number>;
  band: SavingsBand;
}
