import { and, eq } from "drizzle-orm";
import { db, tables } from "@/lib/db";
import { appUrl, fail, json } from "@/lib/http";
import { safeEqual } from "@/lib/security/crypto";
import { syncConnection, usageSummaryFor } from "@/lib/usage/sync";
import { analyseWorkload } from "@/lib/engine/calculate";
import { createReport } from "@/lib/reports/create";
import { sendEmail } from "@/lib/email/send";
import { weeklySummaryEmail } from "@/lib/email/templates";

const DAY = 86_400_000;

/** Vercel Cron calls this with `Authorization: Bearer $CRON_SECRET`. Nothing else may. */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  const given = request.headers.get("authorization") ?? "";
  if (!secret || !safeEqual(given, `Bearer ${secret}`)) return fail(401, "unauthorized", "Not allowed.");

  const now = Date.now();
  const sendSummaries = new Date(now).getUTCDay() === 1; // Mondays
  const connections = await db()
    .select()
    .from(tables.usageConnections)
    .where(eq(tables.usageConnections.status, "active"));

  let synced = 0, failed = 0, emailed = 0;
  for (const conn of connections) {
    // Two days back, so a late-arriving final bucket from yesterday is picked up and re-written, not doubled.
    const outcome = await syncConnection(conn, now - 2 * DAY, now);
    if (!outcome.ok) { failed++; continue; }
    synced++;

    if (!sendSummaries) continue;
    const [user] = await db()
      .select()
      .from(tables.users)
      .where(and(eq(tables.users.id, conn.userId), eq(tables.users.weeklySummary, true)))
      .limit(1);
    if (!user?.verifiedAt) continue;

    const { summary, lines } = await usageSummaryFor(conn.id, 30, now);
    if (lines.length === 0) continue;
    const report = analyseWorkload(lines);
    const reportId = await createReport(lines);
    const sent = await sendEmail(
      weeklySummaryEmail(user.email, `${appUrl()}/r/${reportId}`, {
        provider: conn.provider === "openai" ? "OpenAI" : "Anthropic",
        days: summary.days,
        currentMonthly: report.currentMonthly,
        optimisedMonthly: report.optimisedMonthly,
        monthlySaving: report.monthlySaving,
      }),
    );
    if (sent.ok) emailed++;
  }
  // Counts only: no keys, emails or usage figures in logs or the response.
  return json({ connections: connections.length, synced, failed, emailed });
}
