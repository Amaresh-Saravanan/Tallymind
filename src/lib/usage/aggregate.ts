import { MODELS } from "../pricing/catalog";
import type { WorkloadLine } from "../engine/types";

/** One day of usage for one model, from a CSV row or a provider usage API. */
export interface UsageRow {
  day: string; // YYYY-MM-DD
  model: string; // provider's own name, possibly with a date suffix
  /** null when the source does not report request counts. */
  requests: number | null;
  /** All input tokens, including cached ones. */
  inputTokens: number;
  cachedTokens: number;
  outputTokens: number;
}

export interface AggregatedModel {
  modelId: string;
  requests: number;
  inputTokens: number;
  cachedTokens: number;
  outputTokens: number;
}

export interface UsageSummary {
  from: string;
  to: string;
  days: number;
  models: AggregatedModel[];
  /** Models seen in the data that are not in the price catalog. */
  unknownModels: string[];
  /** Catalog models that had tokens but no request count, so no line can be built. */
  missingRequestCounts: string[];
  totalRequests: number;
  totalInputTokens: number;
  totalOutputTokens: number;
}

/** Maps a provider's model name (e.g. "claude-haiku-5-5-20261001") to a catalog id by longest prefix. */
export function matchModel(name: string): string | null {
  const n = name.trim().toLowerCase();
  let best: string | null = null;
  for (const m of MODELS) {
    if ((n === m.id || n.startsWith(m.id + "-") || n.startsWith(m.id + "@")) && (!best || m.id.length > best.length)) {
      best = m.id;
    }
  }
  return best;
}

function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000) + 1;
}

export function summarise(rows: UsageRow[]): UsageSummary {
  const days = rows.map((r) => r.day).sort();
  const from = days[0] ?? "";
  const to = days.at(-1) ?? "";
  const byModel = new Map<string, AggregatedModel & { unknownRequests: boolean }>();
  const unknown = new Set<string>();

  for (const r of rows) {
    const id = matchModel(r.model);
    if (!id) {
      unknown.add(r.model);
      continue;
    }
    const agg = byModel.get(id) ?? { modelId: id, requests: 0, inputTokens: 0, cachedTokens: 0, outputTokens: 0, unknownRequests: false };
    if (r.requests === null) agg.unknownRequests = true;
    agg.requests += r.requests ?? 0;
    agg.inputTokens += r.inputTokens;
    agg.cachedTokens += r.cachedTokens;
    agg.outputTokens += r.outputTokens;
    byModel.set(id, agg);
  }

  const all = [...byModel.values()];
  const models = all
    .filter((m) => !m.unknownRequests)
    .map((m) => ({ modelId: m.modelId, requests: m.requests, inputTokens: m.inputTokens, cachedTokens: m.cachedTokens, outputTokens: m.outputTokens }));
  return {
    from,
    to,
    days: rows.length ? daysBetween(from, to) : 0,
    models,
    unknownModels: [...unknown].sort(),
    missingRequestCounts: all.filter((m) => m.unknownRequests).map((m) => m.modelId),
    totalRequests: models.reduce((t, m) => t + m.requests, 0),
    totalInputTokens: models.reduce((t, m) => t + m.inputTokens, 0),
    totalOutputTokens: models.reduce((t, m) => t + m.outputTokens, 0),
  };
}

const DAYS_PER_MONTH = 30;

/**
 * Turns measured usage into form lines. Request volume, average token sizes and the cached-prefix
 * share are measured; task type, quality bar and the can-wait share are not in any export, so they
 * start at neutral defaults for the visitor to set (PRD journey 3, step 4).
 */
export function toWorkloadLines(summary: UsageSummary): WorkloadLine[] {
  return summary.models
    .filter((m) => m.requests > 0)
    .map((m, i) => ({
      id: `usage-${i + 1}`,
      label: `Imported: ${m.modelId}`,
      modelId: m.modelId,
      requestsPerMonth: Math.max(1, Math.round((m.requests / summary.days) * DAYS_PER_MONTH)),
      avgInputTokens: Math.max(1, Math.round(m.inputTokens / m.requests)),
      avgOutputTokens: Math.max(1, Math.round(m.outputTokens / m.requests)),
      task: "chat" as const,
      quality: "good-enough" as const,
      cachedPrefixShare: m.inputTokens > 0 ? Math.min(1, Math.max(0, m.cachedTokens / m.inputTokens)) : 0,
      deferrableShare: 0,
    }));
}
