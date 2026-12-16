import { z } from "zod";
import { db, tables } from "@/lib/db";
import { appUrl, emailSchema, json, limited, readJson } from "@/lib/http";
import { LIMITS } from "@/lib/security/ratelimit";
import { randomToken, sha256 } from "@/lib/security/crypto";
import { sendEmail } from "@/lib/email/send";
import { signInEmail } from "@/lib/email/templates";

const body = z.object({ email: emailSchema });
const LINK_MINUTES = 15;

export async function POST(request: Request) {
  const byIp = await limited(request, LIMITS.authLinkIp);
  if (byIp) return byIp;
  const parsed = await readJson(request, body, 2 * 1024);
  if (parsed instanceof Response) return parsed;
  const byEmail = await limited(request, LIMITS.authLinkEmail, parsed.email);
  if (byEmail) return byEmail;

  const [user] = await db()
    .insert(tables.users)
    .values({ email: parsed.email })
    .onConflictDoUpdate({ target: tables.users.email, set: { email: parsed.email } })
    .returning({ id: tables.users.id });

  const token = randomToken(32);
  await db().insert(tables.signInLinks).values({
    userId: user.id,
    tokenHash: sha256(token),
    expiresAt: new Date(Date.now() + LINK_MINUTES * 60_000),
  });
  await sendEmail(signInEmail(parsed.email, `${appUrl()}/api/auth/verify?token=${token}`));

  // Same answer whether or not the address was known or the mail was accepted.
  return json({ sent: true });
}
