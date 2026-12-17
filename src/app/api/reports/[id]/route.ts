import { eq } from "drizzle-orm";
import { db, tables } from "@/lib/db";
import { fail, json } from "@/lib/http";
import { REPORT_ID_PATTERN } from "@/lib/reports/ids";
import { toPublicReport, type StoredReport } from "@/lib/reports/public";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!REPORT_ID_PATTERN.test(id)) return fail(404, "not_found", "Report not found.");

  const [row] = await db().select().from(tables.reports).where(eq(tables.reports.id, id)).limit(1);
  if (!row) return fail(404, "not_found", "Report not found.");

  return json(toPublicReport(row as unknown as StoredReport), 200, {
    // Reports never change after creation, so the edge can hold them.
    "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
  });
}
