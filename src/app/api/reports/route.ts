import { z } from "zod";
import { workloadSchema } from "@/lib/engine/schema";
import { json, limited, readJson } from "@/lib/http";
import { LIMITS } from "@/lib/security/ratelimit";
import { createReport } from "@/lib/reports/create";

const body = z.object({ lines: workloadSchema });

export async function POST(request: Request) {
  const blocked = await limited(request, LIMITS.reports);
  if (blocked) return blocked;

  const parsed = await readJson(request, body);
  if (parsed instanceof Response) return parsed;

  // All maths happens on the server, in plain code. The client never supplies results.
  const id = await createReport(parsed.lines);
  return json({ id, url: `/r/${id}` }, 201);
}
