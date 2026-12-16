import { INTAKE_MAX_OUTPUT_TOKENS } from "../security/llm-budget";
import { anthropicBase, openAiBase } from "../upstream";
import { INTAKE_SYSTEM_PROMPT } from "./prompt";
import { parseIntakeOutput, type IntakeParseResult } from "./schema";

export const INTAKE_TIMEOUT_MS = 15_000;

export interface IntakeProvider {
  /** Catalog id of the model used, so its list price sets the spend reservation. */
  modelId: string;
  call(userText: string, signal: AbortSignal): Promise<string>;
}

/** Picks a provider from the keys that are set. Anthropic wins when both exist. Null means AI intake is off. */
export function intakeProviderFromEnv(
  env: Record<string, string | undefined> = process.env,
  fetchImpl: typeof fetch = fetch,
): IntakeProvider | null {
  if (env.ANTHROPIC_API_KEY) {
    const key = env.ANTHROPIC_API_KEY;
    return {
      modelId: "claude-haiku-5-5",
      async call(text, signal) {
        const res = await fetchImpl(`${anthropicBase()}/messages`, {
          method: "POST",
          signal,
          headers: { "content-type": "application/json", "x-api-key": key, "anthropic-version": "2023-06-01" },
          body: JSON.stringify({
            model: "claude-haiku-5-5",
            max_tokens: INTAKE_MAX_OUTPUT_TOKENS,
            system: INTAKE_SYSTEM_PROMPT,
            messages: [{ role: "user", content: text }],
          }),
        });
        if (!res.ok) throw new Error(`Anthropic ${res.status}`);
        const body = (await res.json()) as { content?: { type: string; text?: string }[] };
        return body.content?.filter((c) => c.type === "text").map((c) => c.text).join("") ?? "";
      },
    };
  }
  if (env.OPENAI_API_KEY) {
    const key = env.OPENAI_API_KEY;
    return {
      modelId: "gpt-6-luna",
      async call(text, signal) {
        const res = await fetchImpl(`${openAiBase()}/chat/completions`, {
          method: "POST",
          signal,
          headers: { "content-type": "application/json", authorization: `Bearer ${key}` },
          body: JSON.stringify({
            model: "gpt-6-luna",
            max_completion_tokens: INTAKE_MAX_OUTPUT_TOKENS,
            messages: [
              { role: "system", content: INTAKE_SYSTEM_PROMPT },
              { role: "user", content: text },
            ],
          }),
        });
        if (!res.ok) throw new Error(`OpenAI ${res.status}`);
        const body = (await res.json()) as { choices?: { message?: { content?: string } }[] };
        return body.choices?.[0]?.message?.content ?? "";
      },
    };
  }
  return null;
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
