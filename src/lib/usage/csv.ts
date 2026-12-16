import type { UsageRow } from "./aggregate";

export const MAX_CSV_BYTES = 5 * 1024 * 1024;
export const MAX_CSV_ROWS = 200_000;

/** RFC 4180 parser: quoted fields, escaped quotes, CRLF, and a leading BOM. */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  const src = text.replace(/^﻿/, "");
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (quoted) {
      if (c === '"' && src[i + 1] === '"') { field += '"'; i++; }
      else if (c === '"') quoted = false;
      else field += c;
    } else if (c === '"') quoted = true;
    else if (c === ",") { row.push(field); field = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && src[i + 1] === "\n") i++;
      row.push(field); field = "";
      if (row.some((f) => f.trim() !== "")) rows.push(row);
      row = [];
    } else field += c;
  }
  row.push(field);
  if (row.some((f) => f.trim() !== "")) rows.push(row);
  return rows;
}

/**
 * Column names we accept, per field. These cover the names the OpenAI and Anthropic usage
 * exports and usage APIs use; any unrecognised file is rejected with this list, never guessed at.
 */
const COLUMNS = {
  day: ["date", "day", "start_time", "starting_at", "timestamp", "time", "bucket_start"],
  model: ["model", "model_name", "snapshot", "model_id"],
  requests: ["num_model_requests", "requests", "request_count", "n_requests", "num_requests"],
  input: ["input_tokens", "n_context_tokens_total", "prompt_tokens", "uncached_input_tokens", "context_tokens"],
  output: ["output_tokens", "n_generated_tokens_total", "completion_tokens", "generated_tokens"],
  cached: ["input_cached_tokens", "cache_read_input_tokens", "cached_tokens", "cached_input_tokens"],
  cacheWrite: ["cache_creation_input_tokens", "cache_write_tokens"],
} as const;

export const EXPECTED_COLUMNS_MESSAGE =
  "Expected a usage export with a date column, a model column, input and output token columns " +
  "(for example: date, model, num_model_requests, input_tokens, output_tokens, input_cached_tokens).";

export type CsvResult =
  | { ok: true; rows: UsageRow[]; format: "openai" | "anthropic" | "generic" }
  | { ok: false; code: "empty" | "unknown_columns" | "bad_values" | "too_many_rows"; message: string };

function toDay(value: string): string | null {
  const v = value.trim();
  if (/^\d{9,10}$/.test(v)) return new Date(Number(v) * 1000).toISOString().slice(0, 10);
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? null : d.toISOString().slice(0, 10);
}

function toCount(value: string | undefined): number | null {
  if (value === undefined || value.trim() === "") return null;
  const n = Number(value.replace(/,/g, ""));
  return Number.isFinite(n) && n >= 0 ? Math.round(n) : NaN;
}

export function parseUsageCsv(text: string): CsvResult {
  const table = parseCsv(text);
  if (table.length < 2) return { ok: false, code: "empty", message: "The file has no data rows." };
  if (table.length - 1 > MAX_CSV_ROWS) return { ok: false, code: "too_many_rows", message: `The file has more than ${MAX_CSV_ROWS} rows.` };

  const header = table[0].map((h) => h.trim().toLowerCase().replace(/[\s-]+/g, "_"));
  const find = (names: readonly string[]) => header.findIndex((h) => names.includes(h));
  const idx = {
    day: find(COLUMNS.day),
    model: find(COLUMNS.model),
    requests: find(COLUMNS.requests),
    input: find(COLUMNS.input),
    output: find(COLUMNS.output),
    cached: find(COLUMNS.cached),
    cacheWrite: find(COLUMNS.cacheWrite),
  };
  if (idx.day < 0 || idx.model < 0 || idx.input < 0 || idx.output < 0) {
    return { ok: false, code: "unknown_columns", message: `${EXPECTED_COLUMNS_MESSAGE} Found: ${table[0].join(", ")}.` };
  }

  const anthropicStyle = header.includes("uncached_input_tokens") || header.includes("cache_read_input_tokens");
  const rows: UsageRow[] = [];
  for (let r = 1; r < table.length; r++) {
    const cells = table[r];
    const day = toDay(cells[idx.day] ?? "");
    const model = (cells[idx.model] ?? "").trim();
    const input = toCount(cells[idx.input]);
    const output = toCount(cells[idx.output]);
    const cached = idx.cached >= 0 ? toCount(cells[idx.cached]) : 0;
    const write = idx.cacheWrite >= 0 ? toCount(cells[idx.cacheWrite]) : 0;
    const requests = idx.requests >= 0 ? toCount(cells[idx.requests]) : null;
    if (!day || !model || input === null || output === null || [input, output, cached, write, requests].some((n) => Number.isNaN(n))) {
      return { ok: false, code: "bad_values", message: `Row ${r + 1} has a missing or invalid date, model or token count.` };
    }
    // Anthropic reports uncached input, cache reads and cache writes as separate numbers; the engine wants total input.
    const totalInput = anthropicStyle ? input + (cached ?? 0) + (write ?? 0) : input;
    rows.push({ day, model, requests, inputTokens: totalInput, cachedTokens: cached ?? 0, outputTokens: output });
  }
  return { ok: true, rows, format: anthropicStyle ? "anthropic" : idx.requests >= 0 ? "openai" : "generic" };
}
