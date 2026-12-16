import { z } from "zod";
import { fail, json, limited, readJson } from "@/lib/http";
import { LIMITS } from "@/lib/security/ratelimit";
import { INTAKE_MAX_CHARS, reserveIntakeBudget } from "@/lib/security/llm-budget";
import { pgSpendStore } from "@/lib/db/stores";
import { intakeProviderFromEnv, runIntake } from "@/lib/intake/run";

const body = z.object({ text: z.string().trim().min(10).max(INTAKE_MAX_CHARS) });

/** Every non-success answer includes `fallback: "form"`, so the client can always open the manual form. */
export async function POST(request: Request) {
  const blocked = await limited(request, LIMITS.intake);
  if (blocked) return blocked;

  const parsed = await readJson(request, body, 16 * 1024);
  if (parsed instanceof Response) return parsed;

  const provider = intakeProviderFromEnv();
  if (!provider) {
    return json({ error: { code: "ai_off", message: "Plain-English intake is switched off. Use the form." }, fallback: "form" }, 503);
  }

  // Reserve the worst-case cost first; if the day's cap would be passed, no call is made.
  const reserved = await reserveIntakeBudget(pgSpendStore, parsed.text.length, provider.modelId);
  if (!reserved) {
    return json({ error: { code: "daily_cap", message: "The daily AI budget is used up. The form still works." }, fallback: "form" }, 429);
  }

  const outcome = await runIntake(provider, parsed.text);
  if (!outcome.ok) {
    console.warn("intake failed", outcome.reason); // reason only: never the user's text
    return json({ error: { code: outcome.reason, message: "Couldn't read that, so here's the manual form." }, fallback: "form" }, 502);
  }
  return json({ lines: outcome.lines });
}

export const GET = () => fail(405, "method", "Use POST.");
