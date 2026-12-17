import { describe, expect, it } from "vitest";
import { requestCostMicros } from "../cost";
import { StreamUsage, anthropicUsage, openAiUsage, usageFromBody } from "../usage";
import { applyRouting, estimateInputTokens, routingRuleSchema } from "../routing";

describe("proxy cost maths", () => {
  it("prices plain tokens exactly from the catalog (GPT-6 Luna: $0.10 in, $0.50 out per M)", () => {
    // 1,000,000 in x 0.10 + 200,000 out x 0.50 = $0.20 = 200,000 micro-dollars
    expect(requestCostMicros("gpt-6-luna-2026-10-01", { inputTokens: 1_000_000, cachedTokens: 0, cacheWriteTokens: 0, outputTokens: 200_000 })).toBe(200_000);
  });
  it("bills cache reads and writes at their own rates (Haiku 5.5: 0.01 read, 0.125 write)", () => {
    // 600k plain x 0.1 + 300k read x 0.01 + 100k write x 0.125 + 0 out = 60,000 + 3,000 + 12,500
    expect(requestCostMicros("claude-haiku-5-5", { inputTokens: 1_000_000, cachedTokens: 300_000, cacheWriteTokens: 100_000, outputTokens: 0 })).toBe(75_500);
  });
  it("returns null, not zero, for a model outside the catalog", () => {
    expect(requestCostMicros("mystery-model", { inputTokens: 5, cachedTokens: 0, cacheWriteTokens: 0, outputTokens: 5 })).toBeNull();
  });
  it("never lets reported cache tokens exceed total input", () => {
    const c = requestCostMicros("gpt-6-luna", { inputTokens: 100, cachedTokens: 500, cacheWriteTokens: 0, outputTokens: 0 });
    expect(c).toBe(Math.round(100 * 0.01));
  });
});

describe("usage extraction", () => {
  it("reads OpenAI chat and Responses shapes, with cached tokens", () => {
    expect(openAiUsage({ prompt_tokens: 100, completion_tokens: 20, prompt_tokens_details: { cached_tokens: 40 } })).toMatchObject({ inputTokens: 100, cachedTokens: 40, outputTokens: 20 });
    expect(openAiUsage({ input_tokens: 7, output_tokens: 3 })).toMatchObject({ inputTokens: 7, outputTokens: 3 });
    expect(openAiUsage({})).toBeNull();
  });
  it("adds Anthropic cache reads and writes into total input", () => {
    expect(anthropicUsage({ input_tokens: 10, cache_read_input_tokens: 80, cache_creation_input_tokens: 10, output_tokens: 5 })).toEqual({ inputTokens: 100, cachedTokens: 80, cacheWriteTokens: 10, outputTokens: 5 });
  });
  it("reads a complete response body", () => {
    const r = usageFromBody("anthropic", { model: "claude-haiku-5-5", usage: { input_tokens: 3, output_tokens: 4 } });
    expect(r.model).toBe("claude-haiku-5-5");
    expect(r.usage.outputTokens).toBe(4);
  });

  it("follows an Anthropic stream split at arbitrary chunk boundaries", () => {
    const stream =
      'event: message_start\ndata: {"type":"message_start","message":{"model":"claude-haiku-5-5","usage":{"input_tokens":25,"cache_read_input_tokens":75,"output_tokens":1}}}\n\n' +
      'event: content_block_delta\ndata: {"type":"content_block_delta","delta":{"text":"SECRET PROMPT ECHO"}}\n\n' +
      'event: message_delta\ndata: {"type":"message_delta","usage":{"output_tokens":42}}\n\n';
    const s = new StreamUsage("anthropic");
    for (let i = 0; i < stream.length; i += 7) s.push(stream.slice(i, i + 7));
    const r = s.finish();
    expect(r).toMatchObject({ model: "claude-haiku-5-5", complete: true });
    expect(r.usage).toEqual({ inputTokens: 100, cachedTokens: 75, cacheWriteTokens: 0, outputTokens: 42 });
    expect(JSON.stringify(r)).not.toContain("SECRET");
  });
  it("takes the final OpenAI chunk's usage and marks a stream without usage as incomplete", () => {
    const s = new StreamUsage("openai");
    s.push('data: {"model":"gpt-6-luna","choices":[{"delta":{"content":"hi"}}]}\n\n');
    expect(s.finish().complete).toBe(false);
    const t = new StreamUsage("openai");
    t.push('data: {"model":"gpt-6-luna","choices":[]}\n\ndata: {"model":"gpt-6-luna","choices":[],"usage":{"prompt_tokens":9,"completion_tokens":2}}\n\ndata: [DONE]\n\n');
    expect(t.finish()).toMatchObject({ complete: true, usage: { inputTokens: 9, outputTokens: 2 } });
  });
});

describe("routing rule", () => {
  const rule = { enabled: true, maxInputTokens: 500, targetModelId: "gpt-6-luna" };
  it("is off by default and when disabled", () => {
    expect(applyRouting(null, "openai", "gpt-6.2-sol", 10)).toEqual({ model: "gpt-6.2-sol", routedFrom: null });
    expect(applyRouting({ ...rule, enabled: false }, "openai", "gpt-6.2-sol", 10).routedFrom).toBeNull();
  });
  it("routes short requests to the target and records where they came from", () => {
    expect(applyRouting(rule, "openai", "gpt-6.2-sol-2026-10-01", 120)).toEqual({ model: "gpt-6-luna", routedFrom: "gpt-6.2-sol-2026-10-01" });
  });
  it("keeps long requests, same-model requests, and unknown models where they are", () => {
    expect(applyRouting(rule, "openai", "gpt-6.2-sol", 501).routedFrom).toBeNull();
    expect(applyRouting(rule, "openai", "gpt-6-luna", 10).routedFrom).toBeNull();
    expect(applyRouting(rule, "openai", "custom-finetune", 10).routedFrom).toBeNull();
  });
  it("never moves traffic to another provider, whose key the caller did not send", () => {
    expect(applyRouting(rule, "anthropic", "claude-opus-5-5", 10).routedFrom).toBeNull();
  });
  it("validates the stored rule and estimates size from the request text", () => {
    expect(routingRuleSchema.safeParse({ ...rule, targetModelId: "nope" }).success).toBe(false);
    expect(routingRuleSchema.safeParse({ ...rule, maxInputTokens: 0 }).success).toBe(false);
    expect(estimateInputTokens({ messages: [{ role: "user", content: "x".repeat(400) }] })).toBeGreaterThan(100);
  });
});
