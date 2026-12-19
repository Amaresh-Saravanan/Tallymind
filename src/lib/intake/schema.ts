import { z } from "zod";
import { catalogModelIds, workloadLineSchema } from "../engine/schema";

export const INFERABLE_FIELDS = [
  "modelId",
  "requestsPerMonth",
  "avgInputTokens",
  "avgOutputTokens",
  "task",
  "quality",
  "cachedPrefixShare",
  "deferrableShare",
] as const;

/** One line as the LLM returns it: a workload line (minus our id) plus which fields it had to guess. */
export const intakeLineSchema = workloadLineSchema.omit({ id: true, custom: true }).extend({
  // The intake model only picks from the price list; a custom model is entered by hand.
  modelId: z.enum(catalogModelIds),
  inferred: z.array(z.enum(INFERABLE_FIELDS)).max(INFERABLE_FIELDS.length),
});

export const intakeOutputSchema = z.object({
  lines: z.array(intakeLineSchema).min(1).max(10),
});

export type IntakeLine = z.infer<typeof intakeLineSchema> & { id: string };

export type IntakeParseResult =
  | { ok: true; lines: IntakeLine[] }
  | { ok: false; reason: "no_json" | "invalid_json" | "schema"; detail: string };

/** Pulls a JSON object out of model text (tolerates code fences and chatter) and validates it in code. */
export function parseIntakeOutput(text: string): IntakeParseResult {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start === -1 || end <= start) return { ok: false, reason: "no_json", detail: "No JSON object in the reply." };
  let raw: unknown;
  try {
    raw = JSON.parse(text.slice(start, end + 1));
  } catch (e) {
    return { ok: false, reason: "invalid_json", detail: (e as Error).message };
  }
  const parsed = intakeOutputSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, reason: "schema", detail: parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ") };
  }
  return {
    ok: true,
    lines: parsed.data.lines.map((l, i) => ({ ...l, id: `line-${i + 1}` })),
  };
}
