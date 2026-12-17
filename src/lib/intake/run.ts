import { INTAKE_MAX_OUTPUT_TOKENS } from "../security/llm-budget";
import { geminiBase } from "../upstream";
import { INTAKE_SYSTEM_PROMPT } from "./prompt";
import { parseIntakeOutput, type IntakeParseResult } from "./schema";

export const INTAKE_TIMEOUT_MS = 15_000;

export interface IntakeProvider {
  /** Catalog id of the model used, so its list price sets the spend reservation. */
  modelId: string;
  call(userText: string, signal: AbortSignal): Promise<string>;
}

/** Default Gemini model for intake. Override with GEMINI_MODEL if Google renames it. */
export const DEFAULT_GEMINI_MODEL = "gemini-3.1-flash-lite";

/**
 * Catalog id whose list price sets the spend reservation. It is the dearer of the two Gemini models we
 * might use, so the reservation is an upper bound even though the free tier costs nothing.
 */
const PRICING_MODEL_ID = "gemini-3.5-flash";

/** Intake runs on Google Gemini, read from GEMINI_API_KEY. With no key it is off and the form still works. */
export function intakeProviderFromEnv(
  env: Record<string, string | undefined> = process.env,
  fetchImpl: typeof fetch = fetch,
): IntakeProvider | null {
  const key = env.GEMINI_API_KEY;
  if (!key) return null;
  const model = env.GEMINI_MODEL || DEFAULT_GEMINI_MODEL;
  return {
    modelId: PRICING_MODEL_ID,
    async call(text, signal) {
      const res = await fetchImpl(`${geminiBase()}/models/${encodeURIComponent(model)}:generateContent`, {
        method: "POST",
        signal,
        // The key travels in a header, never in the URL, so it cannot end up in a logged request line.
        headers: { "content-type": "application/json", "x-goog-api-key": key },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: INTAKE_SYSTEM_PROMPT }] },
          contents: [{ role: "user", parts: [{ text }] }],
          generationConfig: { maxOutputTokens: INTAKE_MAX_OUTPUT_TOKENS, temperature: 0, responseMimeType: "application/json" },
        }),
      });
      if (!res.ok) throw new Error(`Gemini ${res.status}`);
      const body = (await res.json()) as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
      return body.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("") ?? "";
    },
  };
}

export type IntakeOutcome = IntakeParseResult | { ok: false; reason: "timeout" | "provider_error"; detail: string };

/** Calls the model once, with a timeout. Any failure becomes a typed outcome so the route can fall back to the form. */
export async function runIntake(provider: IntakeProvider, text: string): Promise<IntakeOutcome> {
  try {
    const reply = await provider.call(text, AbortSignal.timeout(INTAKE_TIMEOUT_MS));
    return parseIntakeOutput(reply);
  } catch (e) {
    const err = e as Error;
    if (err.name === "TimeoutError" || err.name === "AbortError") {
      return { ok: false, reason: "timeout", detail: "The AI step took too long." };
    }
    return { ok: false, reason: "provider_error", detail: err.message };
  }
}
