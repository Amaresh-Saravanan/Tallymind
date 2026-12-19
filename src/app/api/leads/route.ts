import { eq } from "drizzle-orm";
import { z } from "zod";
import { db, tables } from "@/lib/db";
import { appUrl, emailSchema, fail, json, limited, readJson } from "@/lib/http";
import { LIMITS } from "@/lib/security/ratelimit";
import { REPORT_ID_PATTERN } from "@/lib/reports/ids";
import { sendEmail } from "@/lib/email/send";
import { reportEmail } from "@/lib/email/templates";
import type { Report } from "@/lib/engine/types";

const body = z.object({
  email: emailSchema,
  company: z.string().trim().max(120).optional(),
  role: z.string().trim().max(80).optional(),
  spendBand: z.enum(["<1k", "1k-5k", "5k-20k", "20k-50k", "50k+"]).optional(),
  reportId: z.string().regex(REPORT_ID_PATTERN),
});

export async function POST(request: Request) {
  const blocked = await limited(request, LIMITS.leads);
  if (blocked) return blocked;
  const parsed = await readJson(request, body, 8 * 1024);
  if (parsed instanceof Response) return parsed;
  const byEmail = await limited(request, LIMITS.leadsEmail, parsed.email);
  if (byEmail) return byEmail;

  const [report] = await db().select().from(tables.reports).where(eq(tables.reports.id, parsed.reportId)).limit(1);
  if (!report) return fail(404, "not_found", "Report not found.");

  const [lead] = await db()
    .insert(tables.leads)
    .values({ email: parsed.email, company: parsed.company, role: parsed.role, spendBand: parsed.spendBand, reportId: report.id })
    .returning({ id: tables.leads.id });

  const result = report.result as Report;
  const sent = await sendEmail(
    reportEmail(parsed.email, `${appUrl()}/r/${report.id}`, {
      currentMonthly: result.currentMonthly,
      optimisedMonthly: result.optimisedMonthly,
      annualSaving: result.annualSaving,
    }),
  );
  if (sent.ok) await db().update(tables.leads).set({ emailedAt: new Date() }).where(eq(tables.leads.id, lead.id));

  // The lead is saved either way; a mail failure must not lose it or show the visitor an error.
  return json({ saved: true, emailed: sent.ok });
}
