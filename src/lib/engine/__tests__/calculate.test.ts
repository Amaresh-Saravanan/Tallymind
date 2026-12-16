import { describe, expect, it } from "vitest";
import { analyseLine, analyseWorkload, monthlyCost } from "../calculate";
import { getModel } from "../../pricing/catalog";
import { tierFor } from "../tiers";
import type { WorkloadLine } from "../types";

const base: WorkloadLine = {
  id: "support-bot",
  modelId: "gpt-6.3-astra",
  requestsPerMonth: 40_000,
  avgInputTokens: 3_000,
  avgOutputTokens: 400,
  task: "chat",
  quality: "good-enough",
  cachedPrefixShare: 0.7,
  deferrableShare: 0,
};

describe("monthlyCost", () => {
  it("prices a line at list price from the catalog", () => {
    // 40k requests x (3000 x $8 + 400 x $40) / 1M = 40k x $0.04 = $1,600
    expect(monthlyCost(getModel("gpt-6.3-astra"), base, 1, { caching: false, deferral: false })).toBeCloseTo(1600, 6);
  });
});

describe("analyseLine", () => {
  it("lever savings add up exactly to the total saving (no double counting)", () => {
    const result = analyseLine({ ...base, deferrableShare: 0.3 });
    const leverTotal = result.steps.reduce((t, s) => t + s.saving, 0);
    expect(leverTotal).toBeCloseTo(result.currentMonthly - result.withCommitmentMonthly, 6);
  });

  it("never recommends a model that ends up costing more than staying put", () => {
    const result = analyseLine({ ...base, modelId: "ministral-3-3b", quality: "cheapest", task: "classification" });
    expect(result.optimisedMonthly).toBeLessThanOrEqual(result.currentMonthly + 1e-9);
  });

  it("keeps a frontier-tier model when the user must stay frontier", () => {
    const result = analyseLine({ ...base, quality: "frontier" });
    expect(tierFor(result.recommended)).toBe("frontier");
  });
});

describe("analyseWorkload", () => {
  it("adds up several lines and puts big savings in the high band", () => {
    const report = analyseWorkload([
      base,
      { ...base, id: "tagging", task: "classification", quality: "cheapest", requestsPerMonth: 200_000, avgInputTokens: 800, avgOutputTokens: 20, deferrableShare: 1 },
    ]);
    expect(report.monthlySaving).toBeCloseTo(report.currentMonthly - report.optimisedMonthly, 6);
    expect(report.band).toBe("high");
  });
});
