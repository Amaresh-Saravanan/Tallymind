import { eq } from "drizzle-orm";
import { db, tables } from "./db";
import { fail } from "./http";
import { sessionFromCookieHeader } from "./security/session";

export type VerifiedUser = { id: string; email: string };

/** Returns the verified user for this request, or a 401 Response routes can return directly. */
export async function requireUser(request: Request): Promise<VerifiedUser | Response> {
  const session = sessionFromCookieHeader(request.headers.get("cookie"));
  if (!session) return fail(401, "unauthenticated", "Verify your email first.");
  const [user] = await db().select().from(tables.users).where(eq(tables.users.id, session.userId)).limit(1);
  if (!user?.verifiedAt) return fail(401, "unauthenticated", "Verify your email first.");
  return { id: user.id, email: user.email };
}
