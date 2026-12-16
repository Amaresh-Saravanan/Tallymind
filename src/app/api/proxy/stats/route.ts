import { and, desc, eq, gte, sql } from "drizzle-orm";
import { db, tables } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { fail, json } from "@/lib/http";
import { analyseWorkload } from "@/lib/engine/calculate";
import { summarise, toWorkloadLines } from "@/lib/usage/aggregate";

/** Dashboard numbers for one of the caller's proxy keys: ?id=<key id>&days=30 */
export async function GET(request: Request) {
  const user = await requireUser(request);
  if (user instanceof Response) return user;
  const url = new URL(request.url);
  const id = url.searchParams.get("id") ?? "";
  const days = Math.min(90, Math.max(1, Number(url.searchParams.get("days") ?? 30) || 30));
  if (!/^[0-9a-f-]{36}$/.test(id)) return fail(400, "invalid", "Missing key id.");

  const [key] = await db().select({ id: tables.proxyKeys.id }).from(tables.proxyKeys).where(and(eq(tables.proxyKeys.id, id), eq(tables.proxyKeys.userId, user.id))).limit(1);
  if (!key) return fail(404, "not_found", "Proxy key not found.");

  const since = new Date(Date.now() - days * 86_400_000);
  const where = and(eq(tables.proxyRequests.proxyKeyId, id), gte(tables.proxyRequests.at, since));
  const r = tables.proxyRequests;

  const byDayModel = await db()
    .select({
      day: sql<string>`to_char(${r.at} AT TIME ZONE 'UTC', 'YYYY-MM-DD')`,
      model: r.model,
      requests: sql<number>`count(*)::int`,
      inputTokens: sql<number>`coalesce(sum(${r.inputTokens}),0)::bigint`.mapWith(Number),
      cachedTokens: sql<number>`coalesce(sum(${r.cachedTokens}),0)::bigint`.mapWith(Number),
      outputTokens: sql<number>`coalesce(sum(${r.outputTokens}),0)::bigint`.mapWith(Number),
      costMicros: sql<number>`coalesce(sum(${r.costMicros}),0)::bigint`.mapWith(Number),
      latencyMs: sql<number>`coalesce(sum(${r.latencyMs}),0)::bigint`.mapWith(Number),
    })
    .from(r)
    .where(where)
    .groupBy(sql`1`, r.model);

  const recent = await db()
    .select({ at: r.at, provider: r.provider, model: r.model, routedFrom: r.routedFrom, inputTokens: r.inputTokens, outputTokens: r.outputTokens, costMicros: r.costMicros, latencyMs: r.latencyMs, status: r.status })
    .from(r)
    .where(where)
    .orderBy(desc(r.at))
    .limit(50);

  const perDay = new Map<string, number>();
  const perModel = new Map<string, number>();
  let requests = 0, latency = 0, spend = 0;
  for (const row of byDayModel) {
    perDay.set(row.day, (perDay.get(row.day) ?? 0) + row.costMicros);
    perModel.set(row.model, (perModel.get(row.model) ?? 0) + row.costMicros);
    requests += row.requests; latency += row.latencyMs; spend += row.costMicros;
  }

  // "What this traffic would cost on the recommended models": the same engine, fed measured traffic.
  const summary = summarise(byDayModel.map((x) => ({ day: x.day, model: x.model, requests: x.requests, inputTokens: x.inputTokens, cachedTokens: x.cachedTokens, outputTokens: x.outputTokens })));
  const lines = toWorkloadLines({ ...summary, days: Math.max(1, summary.days) });
  const whatIf = lines.length ? analyseWorkload(lines) : null;

  return json({
    days,
    totals: { requests, spendUsd: spend / 1e6, avgLatencyMs: requests ? Math.round(latency / requests) : 0 },
    perDay: [...perDay].sort().map(([day, m]) => ({ day, spendUsd: m / 1e6 })),
    perModel: [...perModel].map(([model, m]) => ({ model, spendUsd: m / 1e6 })).sort((a, b) => b.spendUsd - a.spendUsd),
    recommended: whatIf && { currentMonthly: whatIf.currentMonthly, optimisedMonthly: whatIf.optimisedMonthly, monthlySaving: whatIf.monthlySaving },
    recent: recent.map((x) => ({ ...x, costUsd: x.costMicros === null ? null : x.costMicros / 1e6, routed: x.routedFrom !== null })),
  });
}
