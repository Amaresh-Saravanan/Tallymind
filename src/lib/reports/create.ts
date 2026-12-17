import { analyseWorkload } from "../engine/calculate";
import type { WorkloadLine } from "../engine/types";
import { MODELS } from "../pricing/catalog";
import { db, tables } from "../db";
import { newReportId } from "./ids";

/** Runs the engine and stores the result. The single path every way in uses to make a report. */
export async function createReport(lines: WorkloadLine[]): Promise<string> {
  const result = analyseWorkload(lines);
  const priceChecked = MODELS.map((m) => m.checked).sort().at(-1)!;
  for (let attempt = 0; attempt < 3; attempt++) {
    const id = newReportId();
    try {
      await db().insert(tables.reports).values({ id, lines, result, priceChecked });
      return id;
    } catch (e) {
      if (!/duplicate key|unique/i.test((e as Error).message)) throw e;
    }
  }
  throw new Error("Could not allocate a report id");
}
