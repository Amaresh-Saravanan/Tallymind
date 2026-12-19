import { and, eq, gt, isNull } from "drizzle-orm";
import { db, tables } from "@/lib/db";
import { sha256 } from "@/lib/security/crypto";
import { sessionCookie } from "@/lib/security/session";

const validShape = (token: string) => token.length >= 20 && token.length <= 200;
/** Redirects stay on the host the request came to, so a preview deployment can be tested end to end. */
const to = (request: Request, path: string) => new URL(path, request.url).toString();
const back = (request: Request, status: string) => Response.redirect(to(request, `/connect?status=${status}`), 303);

/**
 * Opening the emailed link does NOT sign in. Mail scanners (Outlook Safe Links, company mail gateways) open
 * links before the person does, and a GET that used up the token would leave them with "expired".
 * So GET only hands the token to the Connect page, where the person presses a button that POSTs it.
 */
export async function GET(request: Request) {
  const token = new URL(request.url).searchParams.get("token") ?? "";
  if (!validShape(token)) return back(request, "invalid");
  return Response.redirect(to(request, `/connect?token=${encodeURIComponent(token)}`), 303);
}

/** Uses the token: from the Connect page's form (form-encoded) or from a script (JSON). */
export async function POST(request: Request) {
  // A form on another site must not be able to sign a visitor in to someone else's account.
  const origin = request.headers.get("origin");
  if (origin && origin !== new URL(request.url).origin) return back(request, "invalid");

  const type = request.headers.get("content-type") ?? "";
  let token = "";
  try {
    if (type.startsWith("application/json")) {
      const body = (await request.json()) as { token?: unknown };
      token = typeof body.token === "string" ? body.token : "";
    } else {
      const value = (await request.formData()).get("token");
      token = typeof value === "string" ? value : "";
    }
  } catch {
    return back(request, "invalid");
  }
  if (!validShape(token)) return back(request, "invalid");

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
  if (!link) return back(request, "expired");

  await db().update(tables.users).set({ verifiedAt: new Date() }).where(and(eq(tables.users.id, link.userId), isNull(tables.users.verifiedAt)));

  return new Response(null, {
    status: 303,
    headers: { Location: to(request, "/connect?status=verified"), "Set-Cookie": sessionCookie(link.userId) },
  });
}
