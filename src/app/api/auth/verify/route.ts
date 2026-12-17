import { and, eq, gt, isNull } from "drizzle-orm";
import { db, tables } from "@/lib/db";
import { appUrl } from "@/lib/http";
import { sha256 } from "@/lib/security/crypto";
import { sessionCookie } from "@/lib/security/session";

export async function GET(request: Request) {
  const token = new URL(request.url).searchParams.get("token") ?? "";
  const back = (status: string) => Response.redirect(`${appUrl()}/connect?status=${status}`, 303);
  if (token.length < 20 || token.length > 200) return back("invalid");

  // One statement marks the link used only if it is still unused and unexpired, so a link works exactly once.
  const [link] = await db()
    .update(tables.signInLinks)
    .set({ usedAt: new Date() })
    .where(
      and(
        eq(tables.signInLinks.tokenHash, sha256(token)),
        isNull(tables.signInLinks.usedAt),
        gt(tables.signInLinks.expiresAt, new Date()),
      ),
    )
    .returning({ userId: tables.signInLinks.userId });
  if (!link) return back("expired");

  await db().update(tables.users).set({ verifiedAt: new Date() }).where(and(eq(tables.users.id, link.userId), isNull(tables.users.verifiedAt)));

  return new Response(null, {
    status: 303,
    headers: { Location: `${appUrl()}/connect?status=verified`, "Set-Cookie": sessionCookie(link.userId) },
  });
}
