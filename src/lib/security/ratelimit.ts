/** Fixed-window rate limiting. The window maths is pure; the store is swappable (Postgres in prod, memory in tests). */

export interface LimitRule {
  name: string;
  limit: number;
  windowSeconds: number;
}

export const LIMITS = {
  reports: { name: "reports", limit: 20, windowSeconds: 60 },
  intake: { name: "intake", limit: 5, windowSeconds: 60 },
  import: { name: "import", limit: 10, windowSeconds: 60 },
  leads: { name: "leads", limit: 5, windowSeconds: 60 },
  /** Report emails to one address, so the form can't be used to flood someone else's inbox. */
  leadsEmail: { name: "leads-email", limit: 3, windowSeconds: 3600 },
  authLinkEmail: { name: "auth-link-email", limit: 3, windowSeconds: 3600 },
  authLinkIp: { name: "auth-link-ip", limit: 10, windowSeconds: 3600 },
  connections: { name: "connections", limit: 10, windowSeconds: 3600 },
  proxy: { name: "proxy", limit: 60, windowSeconds: 60 },
} satisfies Record<string, LimitRule>;

export function windowStart(now: number, windowSeconds: number): number {
  const ms = windowSeconds * 1000;
  return Math.floor(now / ms) * ms;
}

export interface RateStore {
  /** Atomically adds one to the window's count and returns the new count. */
  increment(bucket: string, windowStartMs: number): Promise<number>;
}

export interface LimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

export async function checkLimit(
  store: RateStore,
  rule: LimitRule,
  identity: string,
  now = Date.now(),
): Promise<LimitResult> {
  const start = windowStart(now, rule.windowSeconds);
  const count = await store.increment(`${rule.name}:${identity}`, start);
  return {
    allowed: count <= rule.limit,
    remaining: Math.max(0, rule.limit - count),
    retryAfterSeconds: Math.max(1, Math.ceil((start + rule.windowSeconds * 1000 - now) / 1000)),
  };
}

/** Client IP from the platform's forwarded header. On Vercel the first entry is set by the edge. */
export function clientIp(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || headers.get("x-real-ip")?.trim() || "unknown";
}
