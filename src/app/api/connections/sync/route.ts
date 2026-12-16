import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db, tables } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { fail, json, limited, readJson } from "@/lib/http";
import { LIMITS } from "@/lib/security/ratelimit";
import { THIRTY_DAYS, syncConnection, usageSummaryFor } from "@/lib/usage/sync";

const body = z.object({ id: z.string().uuid() });

/** "Sync now": re-pulls the last 30 days for one of the caller's own connections. */
export async function POST(request: Request) {
  const user = await requireUser(request);
  if (user instanceof Response) return user;
  const blocked = await limited(request, LIMITS.connections, user.id);
  if (blocked) return blocked;
  const parsed = await readJson(request, body, 1024);
  if (parsed instanceof Response) return parsed;

  const [conn] = await db()
    .select()
    .from(tables.usageConnections)
    .where(and(eq(tables.usageConnections.id, parsed.id), eq(tables.usageConnections.userId, user.id)))
    .limit(1);
  if (!conn) return fail(404, "not_found", "Connection not found.");

  const now = Date.now();
  const outcome = await syncConnection(conn, now - THIRTY_DAYS, now);
  if (!outcome.ok) return fail(outcome.reason === "key_rejected" ? 422 : 502, outcome.reason, outcome.reason === "key_rejected" ? "The provider no longer accepts this key." : "Could not reach the provider.");
  const { summary } = await usageSummaryFor(conn.id);
  return json({ synced: true, summary });
}
