import type { TaskType } from "./types";

/**
 * Every number the engine assumes rather than reads from a price page lives here,
 * so the README and the results page can show them and a reviewer can argue with them.
 */
export const ASSUMPTIONS = {
  /** Share of repeated-prefix reads that hit the cache. The rest are cache writes (or full-price misses). */
  cacheHitRate: 0.9,
  /** Providers only cache prefixes above roughly this size, so shorter prefixes get no caching saving. */
  minCacheablePrefixTokens: 1024,
  /** Meterline's committed-capacity discount, applied last, on what is left. The brief says to assume 20%. */
  commitmentDiscount: 0.2,
  /** Savings band thresholds from the brief (USD per month). */
  highSavingsThreshold: 1000,
  lowSavingsThreshold: 50,
  /**
   * Share of requests per task type that are "easy" enough to route to a small model
   * while the rest stay on the chosen model. Conservative guesses; see README Decisions.
   */
  routableShare: {
    chat: 0.3,
    classification: 0.4,
    summarisation: 0.2,
    code: 0.1,
    rag: 0.25,
    agentic: 0.1,
  } satisfies Record<TaskType, number>,
} as const;
