import { sql } from "drizzle-orm";
import { db } from "./index";
import type { RateStore } from "../security/ratelimit";
import type { SpendStore } from "../security/llm-budget";

/** Single-statement upserts, so counts stay correct under concurrent requests (neon-http has no transactions). */
export const pgRateStore: RateStore = {
  async increment(bucket, windowStartMs) {
    const rows = await db().execute<{ count: number }>(sql`
      INSERT INTO rate_limits (bucket, window_start, count)
      VALUES (${bucket}, ${new Date(windowStartMs).toISOString()}, 1)
      ON CONFLICT (bucket, window_start) DO UPDATE SET count = rate_limits.count + 1
      RETURNING count`);
    return Number(rows.rows[0].count);
  },
};

export const pgSpendStore: SpendStore = {
  async tryReserve(day, micros, cap) {
    const rows = await db().execute(sql`
      INSERT INTO llm_spend (day, spent_micros) VALUES (${day}, ${micros})
      ON CONFLICT (day) DO UPDATE SET spent_micros = llm_spend.spent_micros + ${micros}
        WHERE llm_spend.spent_micros + ${micros} <= ${cap}
      RETURNING spent_micros`);
    // A fresh row is only inserted if it alone fits the cap.
    return rows.rows.length > 0 && Number(rows.rows[0].spent_micros) <= cap;
  },
};
