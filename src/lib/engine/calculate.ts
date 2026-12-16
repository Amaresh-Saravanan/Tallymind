import { MODELS, getModel } from "../pricing/catalog";
import type { ModelPrice } from "../pricing/types";
import { ASSUMPTIONS } from "./assumptions";
import { meetsRequirement, minimumTier, tierFor } from "./tiers";
import type {
  LeverName,
  LeverStep,
  LineResult,
  ModelOption,
  Report,
  SavingsBand,
  WorkloadLine,
} from "./types";

const PER_MILLION = 1_000_000;

interface CostOptions {
  caching: boolean;
  deferral: boolean;
}

const NO_LEVERS: CostOptions = { caching: false, deferral: false };

function cachingApplies(model: ModelPrice, prefixTokens: number): boolean {
  return (
    model.cachedInputPerM !== null &&
    prefixTokens >= ASSUMPTIONS.minCacheablePrefixTokens
  );
}

/** USD cost of the input side of one request. */
function inputCost(model: ModelPrice, line: WorkloadLine, caching: boolean): number {
  const prefix = line.avgInputTokens * line.cachedPrefixShare;
  if (!caching || !cachingApplies(model, prefix)) {
    return (line.avgInputTokens * model.inputPerM) / PER_MILLION;
  }
  const rest = line.avgInputTokens - prefix;
  const hit = ASSUMPTIONS.cacheHitRate;
  // A miss either writes the cache (Anthropic) or is billed at the normal input price.
  const missPrice = model.cacheWritePerM ?? model.inputPerM;
  const prefixPricePerM = hit * (model.cachedInputPerM as number) + (1 - hit) * missPrice;
  return (rest * model.inputPerM + prefix * prefixPricePerM) / PER_MILLION;
}

function outputCost(model: ModelPrice, line: WorkloadLine): number {
  return (line.avgOutputTokens * model.outputPerM) / PER_MILLION;
}

/** Monthly USD cost of `share` of a line's traffic running on `model`. */
export function monthlyCost(
  model: ModelPrice,
  line: WorkloadLine,
  share: number,
  options: CostOptions,
): number {
  if (share <= 0) return 0;
  const perRequest = inputCost(model, line, options.caching) + outputCost(model, line);
  const deferMultiplier =
    options.deferral && model.deferDiscount !== null
      ? 1 - line.deferrableShare * model.deferDiscount
      : 1;
  return line.requestsPerMonth * share * perRequest * deferMultiplier;
}

interface Plan {
  model: ModelPrice;
  routeTarget: ModelPrice | null;
  routeShare: number;
  /** Cost with model, routing, caching and deferral applied (before Meterline's discount). */
  optimised: number;
}

function planCost(
  model: ModelPrice,
  target: ModelPrice | null,
  routeShare: number,
  line: WorkloadLine,
): number {
  const stay = 1 - routeShare;
  const all = { caching: true, deferral: true };
  // Routed requests land on a different model with a cold cache, so they get no caching saving.
  return (
    monthlyCost(model, line, stay, all) +
    (target ? monthlyCost(target, line, routeShare, { caching: false, deferral: true }) : 0)
  );
}

/** Cheapest model that can take the "easy" share of a task, other than the chosen model. */
function routingTarget(model: ModelPrice, line: WorkloadLine): ModelPrice | null {
  const floor = minimumTier(line.task, "cheapest");
  let best: ModelPrice | null = null;
  let bestCost = monthlyCost(model, line, 1, NO_LEVERS);
  for (const candidate of MODELS) {
    if (candidate.id === model.id) continue;
    if (!meetsRequirement(candidate, line.task, "cheapest")) continue;
    if (tierFor(candidate, line.task) === "frontier" && floor !== "frontier") {
      // Routing exists to send easy work to small models, not sideways to another flagship.
      continue;
    }
    const cost = monthlyCost(candidate, line, 1, NO_LEVERS);
    if (cost < bestCost) {
      best = candidate;
      bestCost = cost;
    }
  }
  return best;
}

function bestPlanFor(model: ModelPrice, line: WorkloadLine): Plan {
  const withoutRouting: Plan = {
    model,
    routeTarget: null,
    routeShare: 0,
    optimised: planCost(model, null, 0, line),
  };
  const target = routingTarget(model, line);
  if (!target) return withoutRouting;
  const share = ASSUMPTIONS.routableShare[line.task];
  const routed = planCost(model, target, share, line);
  // Only route when it still saves money after caching and deferral are counted.
  return routed < withoutRouting.optimised
    ? { model, routeTarget: target, routeShare: share, optimised: routed }
    : withoutRouting;
}

function candidatesFor(line: WorkloadLine, current: ModelPrice): ModelPrice[] {
  const eligible = MODELS.filter((m) => meetsRequirement(m, line.task, line.quality));
  return eligible.some((m) => m.id === current.id) ? eligible : [current, ...eligible];
}

/**
 * Applies the levers in a fixed order so each one is measured on what the
 * previous ones left. The savings therefore add up exactly to the total:
 * 1. downgrade (changes the price base every later lever uses)
 * 2. routing (splits traffic between two models)
 * 3. caching (only on traffic that stays on the recommended model)
 * 4. batch / off-peak (on the deferrable share, after caching)
 * 5. Meterline commitment (a flat discount on whatever spend is left)
 */
function leverSteps(current: ModelPrice, plan: Plan, line: WorkloadLine): LeverStep[] {
  const stay = 1 - plan.routeShare;
  const target = plan.routeTarget;
  const routed = (opts: CostOptions) =>
    target ? monthlyCost(target, line, plan.routeShare, opts) : 0;

  const c0 = monthlyCost(current, line, 1, NO_LEVERS);
  const c1 = monthlyCost(plan.model, line, 1, NO_LEVERS);
  const c2 = monthlyCost(plan.model, line, stay, NO_LEVERS) + routed(NO_LEVERS);
  const c3 = monthlyCost(plan.model, line, stay, { caching: true, deferral: false }) + routed(NO_LEVERS);
  const c4 = plan.optimised;
  const c5 = c4 * (1 - ASSUMPTIONS.commitmentDiscount);

  const step = (lever: LeverName, before: number, after: number, note: string): LeverStep => ({
    lever,
    costAfter: after,
    saving: before - after,
    note,
  });

  return [
    step("downgrade", c0, c1,
      plan.model.id === current.id
        ? "Already on the cheapest model that meets the quality bar."
        : `Move from ${current.name} to ${plan.model.name}.`),
    step("routing", c1, c2,
      target
        ? `Send about ${Math.round(plan.routeShare * 100)}% of easy ${line.task} requests to ${target.name}.`
        : "No cheaper model to route easy requests to."),
    step("caching", c2, c3,
      cachingApplies(plan.model, line.avgInputTokens * line.cachedPrefixShare)
        ? `Cache the repeated prefix (${Math.round(line.cachedPrefixShare * 100)}% of input), assuming ${Math.round(ASSUMPTIONS.cacheHitRate * 100)}% cache hits.`
        : "No caching saving: the prefix is too short or the model has no cache pricing."),
    step("batch", c3, c4,
      plan.model.deferDiscount !== null && line.deferrableShare > 0
        ? `${plan.model.deferKind === "off-peak" ? "Run" : "Batch"} the ${Math.round(line.deferrableShare * 100)}% of requests that can wait${plan.model.deferKind === "off-peak" ? " in off-peak hours" : ""}.`
        : "No batch saving: nothing can wait, or the model has no batch discount."),
    step("commitment", c4, c5,
      `Meterline committed capacity, assumed at ${Math.round(ASSUMPTIONS.commitmentDiscount * 100)}% off what is left.`),
  ];
}

function tradeOff(option: ModelPrice, current: ModelPrice): string {
  const parts: string[] = [];
  if (option.id === current.id) parts.push("No migration work.");
  else if (option.provider !== current.provider)
    parts.push("New provider: new API key and prompt re-testing.");
  else parts.push("Same provider: usually a one-line model change.");
  if (option.preview) parts.push("Preview model, so prices and behaviour can change.");
  if (option.cachedInputPerM === null) parts.push("No prompt caching.");
  return parts.join(" ");
}

function reasonFor(result: Omit<LineResult, "reason">): string {
  const { current, recommended, line } = result;
  if (recommended.id === current.id) {
    return `${current.name} is already the cheapest model that meets your bar for ${line.task}; the savings come from pricing levers.`;
  }
  const tier = tierFor(recommended, line.task);
  const listCut =
    1 - monthlyCost(recommended, line, 1, NO_LEVERS) / monthlyCost(current, line, 1, NO_LEVERS);
  return `${recommended.name} is rated ${tier} for ${line.task}, which meets your bar, and costs ${Math.round(listCut * 100)}% less than ${current.name} at list price.`;
}

export function analyseLine(line: WorkloadLine): LineResult {
  const current = getModel(line.modelId);
  const plans = candidatesFor(line, current).map((m) => bestPlanFor(m, line));
  // Cheapest first; on a tie keep the model the user already runs.
  plans.sort(
    (a, b) =>
      a.optimised - b.optimised ||
      Number(b.model.id === current.id) - Number(a.model.id === current.id),
  );
  const best = plans[0];
  const steps = leverSteps(current, best, line);

  const topOptions: ModelOption[] = plans
    .filter((p) => meetsRequirement(p.model, line.task, line.quality))
    .slice(0, 3)
    .map((p) => ({
      model: p.model,
      tier: tierFor(p.model, line.task),
      optimisedMonthly: p.optimised,
      tradeOff: tradeOff(p.model, current),
    }));

  const partial = {
    line,
    current,
    recommended: best.model,
    currentMonthly: steps[0].costAfter + steps[0].saving,
    optimisedMonthly: best.optimised,
    withCommitmentMonthly: steps[4].costAfter,
    steps,
    topOptions,
  };
  return { ...partial, reason: reasonFor(partial) };
}

export function savingsBand(monthlySaving: number): SavingsBand {
  if (monthlySaving > ASSUMPTIONS.highSavingsThreshold) return "high";
  if (monthlySaving < ASSUMPTIONS.lowSavingsThreshold) return "low";
  return "medium";
}

export function analyseWorkload(lines: WorkloadLine[]): Report {
  const results = lines.map(analyseLine);
  const sum = (pick: (r: LineResult) => number) => results.reduce((t, r) => t + pick(r), 0);
  const byLever = { downgrade: 0, routing: 0, caching: 0, batch: 0, commitment: 0 } as Record<LeverName, number>;
  for (const r of results) for (const s of r.steps) byLever[s.lever] += s.saving;

  const currentMonthly = sum((r) => r.currentMonthly);
  const optimisedMonthly = sum((r) => r.optimisedMonthly);
  const monthlySaving = currentMonthly - optimisedMonthly;
  return {
    lines: results,
    currentMonthly,
    optimisedMonthly,
    withCommitmentMonthly: sum((r) => r.withCommitmentMonthly),
    monthlySaving,
    annualSaving: monthlySaving * 12,
    byLever,
    band: savingsBand(monthlySaving),
  };
}
