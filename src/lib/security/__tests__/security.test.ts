import { describe, expect, it } from "vitest";
import { decryptSecret, encryptSecret, sha256 } from "../crypto";
import { readSession, signSession } from "../session";
import { checkLimit, clientIp, LIMITS, windowStart, type RateStore } from "../ratelimit";
import {
  DAILY_CAP_MICROS,
  reserveIntakeBudget,
  worstCaseIntakeMicros,
  type SpendStore,
} from "../llm-budget";

const KEY = "ab".repeat(32);
const SESSION_KEY = "s".repeat(40);

describe("AES-256-GCM key encryption", () => {
  it("round-trips and uses a fresh IV each time", () => {
    const a = encryptSecret("sk-admin-secret-1234", KEY);
    const b = encryptSecret("sk-admin-secret-1234", KEY);
    expect(a).not.toBe(b);
    expect(a).not.toContain("sk-admin");
    expect(decryptSecret(a, KEY)).toBe("sk-admin-secret-1234");
  });
  it("rejects tampering and the wrong master key", () => {
    const enc = encryptSecret("secret", KEY);
    const parts = enc.split(".");
    parts[3] = Buffer.from("tampered").toString("base64url");
    expect(() => decryptSecret(parts.join("."), KEY)).toThrow();
    expect(() => decryptSecret(enc, "cd".repeat(32))).toThrow();
  });
  it("refuses a malformed master key", () => {
    expect(() => encryptSecret("x", "short")).toThrow(/64 hex/);
  });
  it("hashes deterministically", () => {
    expect(sha256("a")).toBe(sha256("a"));
    expect(sha256("a")).toHaveLength(64);
  });
});

describe("session cookie", () => {
  it("accepts a fresh signed token and rejects forged or expired ones", () => {
    const now = 1_800_000_000_000;
    const token = signSession("user-1", now, SESSION_KEY);
    expect(readSession(token, now + 1000, SESSION_KEY)?.userId).toBe("user-1");
    expect(readSession(token, now + 31 * 86400 * 1000, SESSION_KEY)).toBeNull();
    expect(readSession(token + "x", now, SESSION_KEY)).toBeNull();
    expect(readSession(token, now, "z".repeat(40))).toBeNull();
    expect(readSession(undefined, now, SESSION_KEY)).toBeNull();
  });
});

function memoryRateStore(): RateStore {
  const counts = new Map<string, number>();
  return {
    async increment(bucket, start) {
      const k = `${bucket}@${start}`;
      counts.set(k, (counts.get(k) ?? 0) + 1);
      return counts.get(k)!;
    },
  };
}

describe("rate limiting", () => {
  it("allows the limit, blocks the next call, and resets in the next window", async () => {
    const store = memoryRateStore();
    const t = Date.UTC(2026, 11, 17, 10, 0, 10);
    for (let i = 0; i < LIMITS.intake.limit; i++) {
      expect((await checkLimit(store, LIMITS.intake, "1.2.3.4", t)).allowed).toBe(true);
    }
    const blocked = await checkLimit(store, LIMITS.intake, "1.2.3.4", t);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBe(50);
    expect((await checkLimit(store, LIMITS.intake, "9.9.9.9", t)).allowed).toBe(true);
    expect((await checkLimit(store, LIMITS.intake, "1.2.3.4", t + 60_000)).allowed).toBe(true);
  });
  it("aligns windows and reads the forwarded IP", () => {
    expect(windowStart(125_000, 60)).toBe(120_000);
    expect(clientIp(new Headers({ "x-forwarded-for": "5.6.7.8, 10.0.0.1" }))).toBe("5.6.7.8");
    expect(clientIp(new Headers())).toBe("unknown");
  });
});

describe("daily LLM spend cap", () => {
  function memorySpend(): SpendStore & { total: number } {
    const s = {
      total: 0,
      async tryReserve(_day: string, micros: number, cap: number) {
        if (s.total + micros > cap) return false;
        s.total += micros;
        return true;
      },
    };
    return s;
  }
  it("worst case for a maximum-length request is under two cents, even priced as the dearer Gemini model", () => {
    const micros = worstCaseIntakeMicros(2000, "gemini-3.5-flash");
    expect(micros).toBeGreaterThan(0);
    expect(micros).toBeLessThan(20_000); // under $0.02
  });
  it("stops reserving once the cap would be exceeded and never goes over it", async () => {
    const store = memorySpend();
    let allowed = 0;
    for (let i = 0; i < 100_000; i++) {
      if (await reserveIntakeBudget(store, 2000, "gemini-3.5-flash")) allowed++;
      else break;
    }
    expect(allowed).toBeGreaterThan(100);
    expect(store.total).toBeLessThanOrEqual(DAILY_CAP_MICROS);
    expect(DAILY_CAP_MICROS).toBeLessThan(5_000_000);
    expect(await reserveIntakeBudget(store, 2000, "gemini-3.5-flash")).toBe(false);
  });
});
