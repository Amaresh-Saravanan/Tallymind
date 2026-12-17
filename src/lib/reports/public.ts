import { ASSUMPTIONS } from "../engine/assumptions";
import type { Report, WorkloadLine } from "../engine/types";

export interface StoredReport {
  id: string;
  lines: WorkloadLine[];
  result: Report;
  priceChecked: string;
  createdAt: Date;
}

/**
 * The public view of a report. It is built from an explicit allow-list, so a column
 * added to the table later is never exposed by accident. Email and company live in
 * `leads` and are never passed in here.
 */
export function toPublicReport(r: StoredReport) {
  return {
    id: r.id,
    createdAt: r.createdAt.toISOString(),
    priceChecked: r.priceChecked,
    lines: r.lines,
    result: r.result,
    assumptions: {
      cacheHitRate: ASSUMPTIONS.cacheHitRate,
      minCacheablePrefixTokens: ASSUMPTIONS.minCacheablePrefixTokens,
      commitmentDiscount: ASSUMPTIONS.commitmentDiscount,
      routableShare: ASSUMPTIONS.routableShare,
      highSavingsThreshold: ASSUMPTIONS.highSavingsThreshold,
      lowSavingsThreshold: ASSUMPTIONS.lowSavingsThreshold,
    },
  };
}
