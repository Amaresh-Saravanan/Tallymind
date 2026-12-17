import type { QualityRequirement, QualityTier, TaskType } from "../engine/types";

const usd0 = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
const usd2 = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 2, maximumFractionDigits: 2 });
const int = new Intl.NumberFormat("en-US");

/** Whole dollars from $100 up, cents below it, so small bills still read sensibly. */
export function usd(n: number): string {
  return Math.abs(n) >= 100 ? usd0.format(n) : usd2.format(n);
}

export function count(n: number): string {
  return int.format(Math.round(n));
}

export function pct(share: number): string {
  return `${Math.round(share * 100)}%`;
}

export const TASK_LABELS: Record<TaskType, string> = {
  chat: "Chat",
  classification: "Classification or extraction",
  summarisation: "Summarisation",
  code: "Code generation",
  rag: "RAG or Q&A",
  agentic: "Agentic, multi-step",
};

export const QUALITY_LABELS: Record<QualityRequirement, string> = {
  frontier: "Must stay frontier",
  "good-enough": "Good enough is fine",
  cheapest: "Cheapest that works",
};

export const TIER_LABELS: Record<QualityTier, string> = {
  frontier: "Frontier",
  strong: "Strong",
  efficient: "Efficient",
};

export const LEVER_LABELS = {
  downgrade: "Model switch",
  routing: "Routing",
  caching: "Prompt caching",
  batch: "Batch or off-peak",
  commitment: "Meterline commitment",
} as const;
