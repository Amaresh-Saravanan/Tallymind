import { describe, expect, it } from "vitest";
import { parseIntakeOutput } from "../schema";
import { intakeProviderFromEnv, runIntake } from "../run";
import { INTAKE_SYSTEM_PROMPT } from "../prompt";
import { INTAKE_PROMPT_TOKENS, estimateTokens } from "../../security/llm-budget";

const goodLine = {
  label: "Support bot",
  modelId: "gpt-6.2-sol",
  requestsPerMonth: 40000,
  avgInputTokens: 1800,
  avgOutputTokens: 300,
  task: "chat",
  quality: "good-enough",
  cachedPrefixShare: 0.5,
  deferrableShare: 0,
  inferred: ["avgInputTokens", "avgOutputTokens"],
};

describe("LLM intake output validation", () => {
  it("accepts a valid reply wrapped in a code fence and assigns ids", () => {
    const r = parseIntakeOutput("Sure!\n```json\n" + JSON.stringify({ lines: [goodLine, goodLine] }) + "\n```");
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.lines.map((l) => l.id)).toEqual(["line-1", "line-2"]);
  });

  it("rejects a model id that is not in the price catalog", () => {
    const r = parseIntakeOutput(JSON.stringify({ lines: [{ ...goodLine, modelId: "gpt-9-imaginary" }] }));
    expect(r).toMatchObject({ ok: false, reason: "schema" });
  });

  it("rejects out-of-range numbers, bad enums, and unknown inferred names", () => {
    for (const bad of [
      { ...goodLine, cachedPrefixShare: 1.5 },
      { ...goodLine, requestsPerMonth: -3 },
      { ...goodLine, avgInputTokens: 12.5 },
      { ...goodLine, task: "poetry" },
      { ...goodLine, inferred: ["apiKey"] },
    ]) {
      expect(parseIntakeOutput(JSON.stringify({ lines: [bad] })).ok).toBe(false);
    }
  });

  it("rejects prose, broken JSON, and an empty line list", () => {
    expect(parseIntakeOutput("I could not help with that.")).toMatchObject({ ok: false, reason: "no_json" });
    expect(parseIntakeOutput('{"lines":[{"label":}')).toMatchObject({ ok: false, reason: "invalid_json" });
    expect(parseIntakeOutput('{"lines":[]}')).toMatchObject({ ok: false, reason: "schema" });
  });

  it("falls back with a typed outcome when the provider fails or times out", async () => {
    const failing = { modelId: "claude-haiku-5-5", call: async () => { throw new Error("Anthropic 500"); } };
    expect(await runIntake(failing, "x")).toMatchObject({ ok: false, reason: "provider_error" });
    const timeout = { modelId: "claude-haiku-5-5", call: async () => { throw Object.assign(new Error("t"), { name: "TimeoutError" }); } };
    expect(await runIntake(timeout, "x")).toMatchObject({ ok: false, reason: "timeout" });
    const garbage = { modelId: "claude-haiku-5-5", call: async () => "not json" };
    expect(await runIntake(garbage, "x")).toMatchObject({ ok: false, reason: "no_json" });
  });

  it("is off when no key is set, and picks a provider from the key that is", () => {
    expect(intakeProviderFromEnv({})).toBeNull();
    expect(intakeProviderFromEnv({ OPENAI_API_KEY: "k" })?.modelId).toBe("gpt-6-luna");
    expect(intakeProviderFromEnv({ ANTHROPIC_API_KEY: "k", OPENAI_API_KEY: "k" })?.modelId).toBe("claude-haiku-5-5");
  });

  it("keeps the real prompt within the size the spend reservation assumes", () => {
    expect(estimateTokens(INTAKE_SYSTEM_PROMPT.length)).toBeLessThanOrEqual(INTAKE_PROMPT_TOKENS);
  });
});
