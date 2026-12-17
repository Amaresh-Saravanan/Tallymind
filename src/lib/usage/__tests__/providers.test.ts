import { describe, expect, it } from "vitest";
import { KeyRejectedError, fetchUsage, looksLikeAdminKey, parseAnthropicUsage, parseOpenAiUsage } from "../providers";

describe("provider usage parsing", () => {
  it("reads OpenAI daily buckets grouped by model", () => {
    const rows = parseOpenAiUsage({
      data: [{ start_time: 1_793_491_200, results: [{ model: "gpt-6-luna", num_model_requests: 12, input_tokens: 900, input_cached_tokens: 400, output_tokens: 50 }, { input_tokens: 5 }] }],
    });
    expect(rows).toEqual([{ day: "2026-11-01", model: "gpt-6-luna", requests: 12, inputTokens: 900, cachedTokens: 400, outputTokens: 50 }]);
  });

  it("sums Anthropic uncached, cache-read and cache-write input and leaves requests unknown", () => {
    const rows = parseAnthropicUsage({
      data: [{ starting_at: "2026-11-01T00:00:00Z", results: [{ model: "claude-haiku-5-5", uncached_input_tokens: 100, cache_read_input_tokens: 800, cache_creation: { ephemeral_5m_input_tokens: 60, ephemeral_1h_input_tokens: 40 }, output_tokens: 30 }] }],
    });
    expect(rows).toEqual([{ day: "2026-11-01", model: "claude-haiku-5-5", requests: null, inputTokens: 1000, cachedTokens: 800, outputTokens: 30 }]);
  });
});

describe("fetchUsage", () => {
  const ok = (body: unknown) => new Response(JSON.stringify(body), { status: 200 });

  it("follows pagination and sends the key only in the provider's auth header", async () => {
    const seen: { url: string; headers: Record<string, string> }[] = [];
    const pages = [
      { data: [{ start_time: 1_793_491_200, results: [{ model: "gpt-6-luna", num_model_requests: 1, input_tokens: 1, output_tokens: 1 }] }], has_more: true, next_page: "p2" },
      { data: [{ start_time: 1_793_577_600, results: [{ model: "gpt-6-luna", num_model_requests: 2, input_tokens: 2, output_tokens: 2 }] }], has_more: false },
    ];
    const f = (async (url: string, init: RequestInit) => {
      seen.push({ url, headers: init.headers as Record<string, string> });
      return ok(pages[seen.length - 1]);
    }) as unknown as typeof fetch;
    const rows = await fetchUsage("openai", "sk-admin-test-key-000000000000", 0, 86_400_000, f);
    expect(rows).toHaveLength(2);
    expect(seen[1].url).toContain("page=p2");
    expect(seen[0].headers.authorization).toBe("Bearer sk-admin-test-key-000000000000");
    expect(seen[0].url).not.toContain("sk-admin");
  });

  it("raises KeyRejectedError on 401 and 403, and a plain error on other failures", async () => {
    const status = (s: number) => (async () => new Response("", { status: s })) as unknown as typeof fetch;
    await expect(fetchUsage("anthropic", "k", 0, 1, status(401))).rejects.toBeInstanceOf(KeyRejectedError);
    await expect(fetchUsage("anthropic", "k", 0, 1, status(403))).rejects.toBeInstanceOf(KeyRejectedError);
    await expect(fetchUsage("anthropic", "k", 0, 1, status(500))).rejects.not.toBeInstanceOf(KeyRejectedError);
  });

  it("flags a non-admin Anthropic key before any network call", () => {
    expect(looksLikeAdminKey("anthropic", "sk-ant-api03-abcdefghijklmnop")).toBe(false);
    expect(looksLikeAdminKey("anthropic", "sk-ant-admin01-abcdefghijklmnop")).toBe(true);
  });
});
