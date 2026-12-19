import { createHmac } from "node:crypto";
import { safeEqual } from "./crypto";

export const SESSION_COOKIE = "tm_session";
export const SESSION_DAYS = 30;

export interface Session {
  userId: string;
  /** Unix seconds. */
  exp: number;
}

function secret(): string {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 32) throw new Error("SESSION_SECRET must be at least 32 characters");
  return s;
}

const mac = (body: string, key: string) =>
  createHmac("sha256", key).update(body).digest("base64url");

export function signSession(userId: string, now = Date.now(), key = secret()): string {
  const payload: Session = { userId, exp: Math.floor(now / 1000) + SESSION_DAYS * 86400 };
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `${body}.${mac(body, key)}`;
}

export function readSession(token: string | undefined, now = Date.now(), key = secret()): Session | null {
  if (!token) return null;
  const [body, sig] = token.split(".");
  if (!body || !sig || !safeEqual(sig, mac(body, key))) return null;
  try {
    const s = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as Session;
    if (typeof s.userId !== "string" || typeof s.exp !== "number") return null;
    return s.exp * 1000 > now ? s : null;
  } catch {
    return null;
  }
}

export function sessionFromCookieHeader(header: string | null): Session | null {
  if (!header) return null;
  for (const part of header.split(";")) {
    const [name, ...rest] = part.trim().split("=");
    if (name === SESSION_COOKIE) return readSession(rest.join("="));
  }
  return null;
}

export function sessionCookie(userId: string): string {
  const maxAge = SESSION_DAYS * 86400;
  return `${SESSION_COOKIE}=${signSession(userId)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}`;
}

/** Expires the session cookie in the browser. */
export function clearedSessionCookie(): string {
  return `${SESSION_COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`;
}
