import { and, eq, gte, sql } from "drizzle-orm";
import { db, tables } from "../db";
import { decryptSecret } from "../security/crypto";
import { fetchUsage, KeyRejectedError, type UsageProvider } from "./providers";
import { summarise, toWorkloadLines, type UsageRow } from "./aggregate";

const DAY = 86_400_000;

export async function storeUsage(connectionId: string, rows: UsageRow[]): Promise<void> {
  // Merge rows that share a day and model first: one INSERT cannot touch the same key twice.
  const merged = new Map<string, UsageRow>();
  for (const r of rows) {
    const k = `${r.day}|${r.model}`;
    const m = merged.get(k);
    if (!m) merged.set(k, { ...r });
    else {
      m.requests = m.requests === null || r.requests === null ? null : m.requests + r.requests;
      m.inputTokens += r.inputTokens;
      m.cachedTokens += r.cachedTokens;
      m.outputTokens += r.outputTokens;
    }
  }
  const values = [...merged.values()].map((r) => ({ connectionId, ...r }));
  for (let i = 0; i < values.length; i += 500) {
    await db()
      .insert(tables.usageDaily)
      .values(values.slice(i, i + 500))
      .onConflictDoUpdate({
        target: [tables.usageDaily.connectionId, tables.usageDaily.day, tables.usageDaily.model],
        set: {
          requests: sqlExcluded("requests"),
          inputTokens: sqlExcluded("input_tokens"),
          cachedTokens: sqlExcluded("cached_tokens"),
          outputTokens: sqlExcluded("output_tokens"),
        },
      });
  }
}

const sqlExcluded = (col: string) => sql.raw(`excluded.${col}`);

export type SyncOutcome = { ok: true; rows: number } | { ok: false; reason: "key_rejected" | "provider_error" };

/** Pulls `[fromMs, toMs)` for one connection. A rejected key marks the connection invalid; the key is never logged. */
export async function syncConnection(
  conn: { id: string; provider: string; encryptedKey: string },
  fromMs: number,
  toMs: number,
): Promise<SyncOutcome> {
  try {
    const key = decryptSecret(conn.encryptedKey);
    const rows = await fetchUsage(conn.provider as UsageProvider, key, fromMs, toMs);
    await storeUsage(conn.id, rows);
    await db()
      .update(tables.usageConnections)
      .set({ lastSyncAt: new Date(), status: "active" })
      .where(eq(tables.usageConnections.id, conn.id));
    return { ok: true, rows: rows.length };
  } catch (e) {
    if (e instanceof KeyRejectedError) {
      await db().update(tables.usageConnections).set({ status: "invalid" }).where(eq(tables.usageConnections.id, conn.id));
      return { ok: false, reason: "key_rejected" };
    }
    console.warn("usage sync failed", conn.id, (e as Error).message);
    return { ok: false, reason: "provider_error" };
  }
}

/** Builds the summary and workload lines for the last `days` days of stored usage. */
export async function usageSummaryFor(connectionId: string, days = 30, now = Date.now()) {
  const since = new Date(now - days * DAY).toISOString().slice(0, 10);
  const stored = await db()
    .select()
    .from(tables.usageDaily)
    .where(and(eq(tables.usageDaily.connectionId, connectionId), gte(tables.usageDaily.day, since)));
  const summary = summarise(stored.map((r) => ({ day: r.day, model: r.model, requests: r.requests, inputTokens: r.inputTokens, cachedTokens: r.cachedTokens, outputTokens: r.outputTokens })));
  return { summary, lines: toWorkloadLines(summary) };
}

export const THIRTY_DAYS = 30 * DAY;
