import { describe, expect, it } from "vitest";
import { MODELS, getModel } from "../../pricing/catalog";
import { analyseLine } from "../calculate";
import { INDEX_SCORES, STRONG_WITHIN_POINTS, isRated, meetsRequirement, tierFor, tierFromScore } from "../tiers";
import type { WorkloadLine } from "../types";

const line: WorkloadLine = {
  id: "x", modelId: "gpt-6.3-astra", requestsPerMonth: 40_000, avgInputTokens: 3000, avgOutputTokens: 400,
  task: "chat", quality: "good-enough", cachedPrefixShare: 0.7, deferrableShare: 0,
};

describe("sourced model tiers", () => {
  it("only scores models that exist in the price catalog", () => {
    const ids = new Set(MODELS.map((m) => m.id));
    for (const id of Object.keys(INDEX_SCORES)) expect(ids.has(id)).toBe(true);
  });

  it("applies the rule: within 10 of the top is frontier, within 30 is strong, below is efficient", () => {
    expect(tierFromScore(65, 65)).toBe("frontier");
    expect(tierFromScore(55, 65)).toBe("frontier"); // exactly on the cut-off
    expect(tierFromScore(54, 65)).toBe("strong");
    expect(tierFromScore(65 - STRONG_WITHIN_POINTS, 65)).toBe("strong"); // 35: exactly on the cut-off
    expect(tierFromScore(65 - STRONG_WITHIN_POINTS - 1, 65)).toBe("efficient");
  });

  it("places the scored models as MODEL_TIERS.md says", () => {
    const tier = (id: string) => tierFor(getModel(id));
    expect(["claude-fable-5-2", "gpt-6.3-astra", "claude-opus-5-5", "gpt-6.2-sol", "claude-sonnet-5-5"].map(tier)).toEqual(Array(5).fill("frontier"));
    expect(["gpt-6.1-terra", "claude-haiku-5-5"].map(tier)).toEqual(["strong", "strong"]);
    expect(["gpt-6-luna", "mistral-large-4", "deepseek-v4-pro", "mistral-small-4", "groq-gpt-oss-120b"].map(tier)).toEqual(Array(5).fill("efficient"));
  });

  it("never recommends a model that has no published score", () => {
    const unrated = MODELS.filter((m) => !isRated(m)).map((m) => m.id);
    expect(unrated.sort()).toEqual(["deepseek-flash", "gemini-3.1-flash-lite", "gemini-3.1-pro-preview", "gemini-3.5-flash", "groq-gpt-oss-20b", "ministral-3-3b"]);
    for (const m of MODELS.filter((m) => !isRated(m))) {
      for (const q of ["frontier", "good-enough", "cheapest"] as const) expect(meetsRequirement(m, "chat", q)).toBe(false);
    }
    const result = analyseLine({ ...line, quality: "cheapest", task: "classification" });
    expect(isRated(result.recommended)).toBe(true);
    for (const o of result.topOptions) expect(isRated(o.model)).toBe(true);
  });

  it("still analyses a visitor who runs an unrated model today, and keeps them on it when nothing rated is cheaper", () => {
    const r = analyseLine({ ...line, modelId: "gemini-3.1-pro-preview" });
    expect(r.current.id).toBe("gemini-3.1-pro-preview");
    expect(r.optimisedMonthly).toBeLessThanOrEqual(r.currentMonthly + 1e-9);
  });

  it("no longer jumps from a flagship to a small model on a good-enough chat line", () => {
    const r = analyseLine(line);
    expect(["mistral-small-4", "groq-gpt-oss-120b"]).not.toContain(r.recommended.id);
    expect(tierFor(r.recommended)).not.toBe("efficient");
  });
});
