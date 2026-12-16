import { getModel } from "../pricing/catalog";

/** Hard stop for intake LLM spend per UTC day, in millionths of a dollar. The brief says under $5; we stop at $4. */
export const DAILY_CAP_MICROS = 4_000_000;

export const INTAKE_MAX_CHARS = 2000;
export const INTAKE_MAX_OUTPUT_TOKENS = 1500;
/** Fixed system prompt size, rounded up. Checked against the real prompt in tests. */
export const INTAKE_PROMPT_TOKENS = 1200;

/** Cheap upper bound of tokens: 1 token per 3 characters is pessimistic for English. */
export function estimateTokens(chars: number): number {
  return Math.ceil(chars / 3);
}

/** Worst-case cost of one intake call in micro-dollars, rounded up. Reserved before the call is made. */
export function worstCaseIntakeMicros(inputChars: number, modelId: string): number {
  const m = getModel(modelId);
  const inTokens = INTAKE_PROMPT_TOKENS + estimateTokens(inputChars);
  return Math.ceil(inTokens * m.inputPerM + INTAKE_MAX_OUTPUT_TOKENS * m.outputPerM);
}

export function utcDay(now = Date.now()): string {
  return new Date(now).toISOString().slice(0, 10);
}

export interface SpendStore {
  /** Adds `micros` only if the day's total stays within `cap`. Returns false (and adds nothing) otherwise. */
  tryReserve(day: string, micros: number, cap: number): Promise<boolean>;
}

export async function reserveIntakeBudget(
  store: SpendStore,
  inputChars: number,
  modelId: string,
  now = Date.now(),
): Promise<boolean> {
  return store.tryReserve(utcDay(now), worstCaseIntakeMicros(inputChars, modelId), DAILY_CAP_MICROS);
}
