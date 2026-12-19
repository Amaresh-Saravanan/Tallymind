import { eq } from "drizzle-orm";
import { db, tables } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { json } from "@/lib/http";
import { clearedSessionCookie } from "@/lib/security/session";

/** What we hold for the signed-in email, beyond the keys the other routes list. */
export async function GET(request: Request) {
  const user = await requireUser(request);
  if (user instanceof Response) return user;
  const leads = await db().select({ id: tables.leads.id }).from(tables.leads).where(eq(tables.leads.email, user.email));
  return json({ email: user.email, savedReportEmails: leads.length });
}

/**
 * Deletes everything tied to this email: the user row (usage keys, synced usage, proxy keys, proxy logs and
 * sign-in links go with it by cascade) and every "email me this report" entry. Reports stay, since they hold
 * no email and other people may have the link.
 */
export async function DELETE(request: Request) {
  const user = await requireUser(request);
  if (user instanceof Response) return user;
  await db().delete(tables.leads).where(eq(tables.leads.email, user.email));
  await db().delete(tables.users).where(eq(tables.users.id, user.id));
  return json({ deleted: true }, 200, { "Set-Cookie": clearedSessionCookie() });
}
