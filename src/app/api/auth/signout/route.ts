import { clearedSessionCookie } from "@/lib/security/session";

/** Signs this browser out. Sessions are signed cookies, so clearing the cookie is the whole job. */
export async function POST() {
  return Response.json({ signedOut: true }, { headers: { "Set-Cookie": clearedSessionCookie() } });
}
