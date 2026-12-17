import { describe, expect, it } from "vitest";
import { parseIntakeOutput } from "../schema";
import { DEFAULT_GEMINI_MODEL, intakeProviderFromEnv, runIntake } from "../run";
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
    const failing = { modelId: "gemini-3.5-flash", call: async () => { throw new Error("Anthropic 500"); } };
    expect(await runIntake(failing, "x")).toMatchObject({ ok: false, reason: "provider_error" });
    const timeout = { modelId: "gemini-3.5-flash", call: async () => { throw Object.assign(new Error("t"), { name: "TimeoutError" }); } };
    expect(await runIntake(timeout, "x")).toMatchObject({ ok: false, reason: "timeout" });
    const garbage = { modelId: "gemini-3.5-flash", call: async () => "not json" };
    expect(await runIntake(garbage, "x")).toMatchObject({ ok: false, reason: "no_json" });
  });

  it("is off without GEMINI_API_KEY, and ignores OpenAI and Anthropic keys", () => {
    expect(intakeProviderFromEnv({})).toBeNull();
    expect(intakeProviderFromEnv({ OPENAI_API_KEY: "k", ANTHROPIC_API_KEY: "k" })).toBeNull();
  });

  it("calls Gemini with the key in a header, JSON output requested, and reads the reply text", async () => {
    let seen: { url: string; headers: Record<string, string>; body: Record<string, unknown> } | undefined;
    const f = (async (url: string, init: RequestInit) => {
      seen = { url, headers: init.headers as Record<string, string>, body: JSON.parse(init.body as string) };
      return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: '{"lines":[' }, { text: "]}" }] } }] }), { status: 200 });
    }) as unknown as typeof fetch;
    const provider = intakeProviderFromEnv({ GEMINI_API_KEY: "secret-key-123" }, f)!;
    expect(provider.call).toBeTypeOf("function");
    const text = await provider.call("my workload", new AbortController().signal);
    expect(text).toBe('{"lines":[]}');
    expect(seen!.url).toContain(`/models/${DEFAULT_GEMINI_MODEL}:generateContent`);
    expect(seen!.url).not.toContain("secret-key-123");
    expect(seen!.headers["x-goog-api-key"]).toBe("secret-key-123");
    expect((seen!.body.generationConfig as Record<string, unknown>).responseMimeType).toBe("application/json");
    expect(JSON.stringify(seen!.body.contents)).toContain("my workload");
  });

  it("turns a Gemini HTTP error into a typed provider_error without leaking the key", async () => {
    const f = (async () => new Response("denied", { status: 403 })) as unknown as typeof fetch;
    const provider = intakeProviderFromEnv({ GEMINI_API_KEY: "secret-key-123" }, f)!;
    const out = await runIntake(provider, "x");
    expect(out).toMatchObject({ ok: false, reason: "provider_error" });
    expect(JSON.stringify(out)).not.toContain("secret-key-123");
  });

  it("keeps the real prompt within the size the spend reservation assumes", () => {
    expect(estimateTokens(INTAKE_SYSTEM_PROMPT.length)).toBeLessThanOrEqual(INTAKE_PROMPT_TOKENS);
  });
});
