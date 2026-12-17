import { cache } from "react";
import { eq } from "drizzle-orm";
import { db, tables } from "../db";
import { REPORT_ID_PATTERN } from "./ids";
import { toPublicReport, type StoredReport } from "./public";

export type PublicReport = ReturnType<typeof toPublicReport>;

/** One read per request, shared by the page and its metadata. Returns null for a bad or unknown id. */
export const loadPublicReport = cache(async (id: string): Promise<PublicReport | null> => {
  if (!REPORT_ID_PATTERN.test(id)) return null;
  const [row] = await db().select().from(tables.reports).where(eq(tables.reports.id, id)).limit(1);
  return row ? toPublicReport(row as unknown as StoredReport) : null;
});
