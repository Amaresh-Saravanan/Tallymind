import { describe, expect, it } from "vitest";
import { parseCsv, parseUsageCsv } from "../csv";
import { matchModel, summarise, toWorkloadLines } from "../aggregate";
import { analyseWorkload } from "../../engine/calculate";

const OPENAI_CSV = `date,model,num_model_requests,input_tokens,output_tokens,input_cached_tokens
2026-11-01,gpt-6.2-sol-2026-10-01,1000,2000000,300000,500000
2026-11-02,gpt-6.2-sol-2026-10-01,1000,2000000,300000,500000
2026-11-02,some-future-model,50,1000,1000,0
`;

describe("usage CSV import", () => {
  it("parses quoted fields, escaped quotes, CRLF and BOM", () => {
    expect(parseCsv('﻿a,b\r\n"x,1","he said ""hi"""\r\n')).toEqual([["a", "b"], ["x,1", 'he said "hi"']]);
  });

  it("reads an OpenAI-style export, groups by model and measures real averages", () => {
    const r = parseUsageCsv(OPENAI_CSV);
    expect(r).toMatchObject({ ok: true, format: "openai" });
    if (!r.ok) return;
    const s = summarise(r.rows);
    expect(s.unknownModels).toEqual(["some-future-model"]);
    expect(s.days).toBe(2);
    const [line] = toWorkloadLines(s);
    expect(line.modelId).toBe("gpt-6.2-sol");
    expect(line.requestsPerMonth).toBe(30_000); // 2000 requests over 2 days, scaled to 30
    expect(line.avgInputTokens).toBe(2000);
    expect(line.avgOutputTokens).toBe(300);
    expect(line.cachedPrefixShare).toBe(0.25);
    // The imported lines go straight into the engine.
    expect(analyseWorkload([line]).currentMonthly).toBeGreaterThan(0);
  });

  it("adds Anthropic cache reads and writes into total input", () => {
    const csv = `date,model,uncached_input_tokens,cache_read_input_tokens,cache_creation_input_tokens,output_tokens,requests
2026-11-01,claude-haiku-5-5-20261001,100,800,100,50,10`;
    const r = parseUsageCsv(csv);
    expect(r).toMatchObject({ ok: true, format: "anthropic" });
    if (r.ok) expect(r.rows[0]).toMatchObject({ inputTokens: 1000, cachedTokens: 800, outputTokens: 50 });
  });

  it("rejects unknown formats and bad values with a clear message", () => {
    expect(parseUsageCsv("a,b\n1,2")).toMatchObject({ ok: false, code: "unknown_columns" });
    expect(parseUsageCsv("date,model,input_tokens,output_tokens\nnot-a-date,gpt-6-luna,1,1")).toMatchObject({ ok: false, code: "bad_values" });
    expect(parseUsageCsv("date,model,input_tokens,output_tokens\n2026-11-01,gpt-6-luna,-5,1")).toMatchObject({ ok: false, code: "bad_values" });
    expect(parseUsageCsv("date,model")).toMatchObject({ ok: false, code: "empty" });
  });

  it("never builds a line for a model without a request count", () => {
    const r = parseUsageCsv("date,model,input_tokens,output_tokens\n2026-11-01,gpt-6-luna,100,100");
    if (!r.ok) throw new Error("expected ok");
    const s = summarise(r.rows);
    expect(s.missingRequestCounts).toEqual(["gpt-6-luna"]);
    expect(toWorkloadLines(s)).toEqual([]);
  });

  it("matches dated model names to the longest catalog id", () => {
    expect(matchModel("gpt-6.2-sol-2026-10-01")).toBe("gpt-6.2-sol");
    expect(matchModel("gpt-6-luna")).toBe("gpt-6-luna");
    expect(matchModel("gpt-6")).toBeNull();
  });
});
