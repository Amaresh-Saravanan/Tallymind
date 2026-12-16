import { z } from "zod";
import { workloadSchema } from "@/lib/engine/schema";
import { analyseWorkload } from "@/lib/engine/calculate";
import { MODELS } from "@/lib/pricing/catalog";
import { db, tables } from "@/lib/db";
import { fail, json, limited, readJson } from "@/lib/http";
import { LIMITS } from "@/lib/security/ratelimit";
import { newReportId } from "@/lib/reports/ids";

const body = z.object({ lines: workloadSchema });

export async function POST(request: Request) {
  const blocked = await limited(request, LIMITS.reports);
  if (blocked) return blocked;

  const parsed = await readJson(request, body);
  if (parsed instanceof Response) return parsed;

  // All maths happens here, in plain code, on the server. The client never supplies results.
  const result = analyseWorkload(parsed.lines);
  const priceChecked = MODELS.map((m) => m.checked).sort().at(-1)!;

  for (let attempt = 0; attempt < 3; attempt++) {
    const id = newReportId();
    try {
      await db().insert(tables.reports).values({ id, lines: parsed.lines, result, priceChecked });
      return json({ id, url: `/r/${id}` }, 201);
    } catch (e) {
      // A primary-key clash on a random 50-bit id is vanishingly rare; retry, but surface anything else.
      if (!/duplicate key|unique/i.test((e as Error).message)) throw e;
    }
  }
  return fail(500, "id_collision", "Could not allocate a report id. Please try again.");
}
