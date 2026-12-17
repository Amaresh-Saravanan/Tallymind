import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db, tables } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { fail, json, limited, readJson } from "@/lib/http";
import { LIMITS } from "@/lib/security/ratelimit";
import { encryptSecret, last4 } from "@/lib/security/crypto";
import { KeyRejectedError, looksLikeAdminKey, testKey } from "@/lib/usage/providers";
import { THIRTY_DAYS, syncConnection, usageSummaryFor } from "@/lib/usage/sync";
import { createReport } from "@/lib/reports/create";

const body = z.object({ provider: z.enum(["openai", "anthropic"]), key: z.string().trim().min(20).max(300) });

/** The only fields ever returned for a connection. The key, encrypted or not, is not among them. */
const safeColumns = {
  id: tables.usageConnections.id,
  provider: tables.usageConnections.provider,
  last4: tables.usageConnections.last4,
  status: tables.usageConnections.status,
  lastSyncAt: tables.usageConnections.lastSyncAt,
  createdAt: tables.usageConnections.createdAt,
};

export async function GET(request: Request) {
  const user = await requireUser(request);
  if (user instanceof Response) return user;
  const rows = await db().select(safeColumns).from(tables.usageConnections).where(eq(tables.usageConnections.userId, user.id));
  return json({ connections: rows });
}

export async function POST(request: Request) {
  const user = await requireUser(request);
  if (user instanceof Response) return user;
  const blocked = await limited(request, LIMITS.connections, user.id);
  if (blocked) return blocked;
  const parsed = await readJson(request, body, 4 * 1024);
  if (parsed instanceof Response) return parsed;

  if (!looksLikeAdminKey(parsed.provider, parsed.key)) {
    return fail(422, "not_admin_key", parsed.provider === "anthropic"
      ? "That does not look like an Anthropic Admin API key (it starts with sk-ant-admin). Regular API keys cannot read usage."
      : "That does not look like an OpenAI Admin key. Regular API keys cannot read usage.");
  }

  try {
    await testKey(parsed.provider, parsed.key);
  } catch (e) {
    if (e instanceof KeyRejectedError) return fail(422, "key_rejected", "The provider rejected that key. Check it is an Admin key with usage access.");
    return fail(502, "provider_error", "Could not reach the provider to test the key. Try again shortly.");
  }

  const [conn] = await db()
    .insert(tables.usageConnections)
    .values({ userId: user.id, provider: parsed.provider, encryptedKey: encryptSecret(parsed.key), last4: last4(parsed.key) })
    .returning({ id: tables.usageConnections.id, provider: tables.usageConnections.provider, last4: tables.usageConnections.last4, encryptedKey: tables.usageConnections.encryptedKey });

  // First pull: the last 30 days, then a report from what came back.
  const now = Date.now();
  const synced = await syncConnection(conn, now - THIRTY_DAYS, now);
  const { summary, lines } = await usageSummaryFor(conn.id);
  const reportId = synced.ok && lines.length > 0 ? await createReport(lines) : null;

  return json(
    { connection: { id: conn.id, provider: conn.provider, last4: conn.last4 }, synced: synced.ok, summary, reportId },
    201,
  );
}

export async function DELETE(request: Request) {
  const user = await requireUser(request);
  if (user instanceof Response) return user;
  const id = new URL(request.url).searchParams.get("id") ?? "";
  if (!/^[0-9a-f-]{36}$/.test(id)) return fail(400, "invalid", "Missing connection id.");
  // Usage rows go with it: usage_daily cascades from the connection.
  const gone = await db()
    .delete(tables.usageConnections)
    .where(and(eq(tables.usageConnections.id, id), eq(tables.usageConnections.userId, user.id)))
    .returning({ id: tables.usageConnections.id });
  if (gone.length === 0) return fail(404, "not_found", "Connection not found.");
  return json({ deleted: true });
}
