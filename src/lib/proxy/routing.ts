import { z } from "zod";
import { MODELS } from "../pricing/catalog";
import type { ProxyProvider } from "./usage";
import { matchModel } from "../usage/aggregate";

export const routingRuleSchema = z.object({
  enabled: z.boolean(),
  /** Requests whose estimated input is at most this many tokens go to the target model. */
  maxInputTokens: z.number().int().min(1).max(200_000),
  targetModelId: z.enum(MODELS.map((m) => m.id) as [string, ...string[]]),
});
export type RoutingRule = z.infer<typeof routingRuleSchema>;

/** Rough input size from the request text only (about 4 characters per token). Used for routing, never for billing. */
export function estimateInputTokens(body: unknown): number {
  const b = (body && typeof body === "object" ? body : {}) as Record<string, unknown>;
  const text = JSON.stringify([b.messages, b.input, b.system, b.prompt]);
  return Math.ceil(text.length / 4);
}

export interface RoutingDecision {
  model: string;
  routedFrom: string | null;
}

/**
 * One rule, off by default. Traffic only moves to a model from the SAME provider, because the proxy
 * forwards the caller's own provider key and that key cannot call another provider.
 */
export function applyRouting(
  rule: RoutingRule | null | undefined,
  provider: ProxyProvider,
  requestedModel: string,
  estimatedInputTokens: number,
): RoutingDecision {
  const keep = { model: requestedModel, routedFrom: null };
  if (!rule?.enabled) return keep;
  const target = MODELS.find((m) => m.id === rule.targetModelId);
  if (!target || target.provider !== provider) return keep;
  const requestedId = matchModel(requestedModel);
  if (!requestedId || requestedId === target.id) return keep;
  if (estimatedInputTokens > rule.maxInputTokens) return keep;
  return { model: target.id, routedFrom: requestedModel };
}
