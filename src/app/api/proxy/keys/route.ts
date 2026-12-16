import { and, eq, isNull } from "drizzle-orm";
import { z } from "zod";
import { db, tables } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { fail, json, readJson } from "@/lib/http";
import { last4, randomToken, sha256 } from "@/lib/security/crypto";
import { routingRuleSchema } from "@/lib/proxy/routing";

const safe = {
  id: tables.proxyKeys.id,
  last4: tables.proxyKeys.last4,
  routingRule: tables.proxyKeys.routingRule,
  createdAt: tables.proxyKeys.createdAt,
};

export async function GET(request: Request) {
  const user = await requireUser(request);
  if (user instanceof Response) return user;
  const keys = await db().select(safe).from(tables.proxyKeys).where(and(eq(tables.proxyKeys.userId, user.id), isNull(tables.proxyKeys.revokedAt)));
  return json({ keys });
}

/** The raw key is returned once, here. Only its hash is stored. */
export async function POST(request: Request) {
  const user = await requireUser(request);
  if (user instanceof Response) return user;
  const active = await db().select({ id: tables.proxyKeys.id }).from(tables.proxyKeys).where(and(eq(tables.proxyKeys.userId, user.id), isNull(tables.proxyKeys.revokedAt)));
  if (active.length >= 5) return fail(409, "too_many_keys", "You have 5 active proxy keys. Revoke one first.");
  const key = randomToken(24, "tm_");
  const [row] = await db().insert(tables.proxyKeys).values({ userId: user.id, keyHash: sha256(key), last4: last4(key) }).returning({ id: tables.proxyKeys.id });
  return json({ id: row.id, key, last4: last4(key), note: "Copy this now. It is not shown again." }, 201);
}

const patch = z.object({ id: z.string().uuid(), routingRule: routingRuleSchema.nullable() });

export async function PATCH(request: Request) {
  const user = await requireUser(request);
  if (user instanceof Response) return user;
  const parsed = await readJson(request, patch, 2 * 1024);
  if (parsed instanceof Response) return parsed;
  const updated = await db()
    .update(tables.proxyKeys)
    .set({ routingRule: parsed.routingRule })
    .where(and(eq(tables.proxyKeys.id, parsed.id), eq(tables.proxyKeys.userId, user.id), isNull(tables.proxyKeys.revokedAt)))
    .returning({ id: tables.proxyKeys.id });
  if (updated.length === 0) return fail(404, "not_found", "Proxy key not found.");
  return json({ updated: true });
}

export async function DELETE(request: Request) {
  const user = await requireUser(request);
  if (user instanceof Response) return user;
  const id = new URL(request.url).searchParams.get("id") ?? "";
  if (!/^[0-9a-f-]{36}$/.test(id)) return fail(400, "invalid", "Missing key id.");
  const revoked = await db()
    .update(tables.proxyKeys)
    .set({ revokedAt: new Date() })
    .where(and(eq(tables.proxyKeys.id, id), eq(tables.proxyKeys.userId, user.id), isNull(tables.proxyKeys.revokedAt)))
    .returning({ id: tables.proxyKeys.id });
  if (revoked.length === 0) return fail(404, "not_found", "Proxy key not found.");
  return json({ revoked: true });
}
