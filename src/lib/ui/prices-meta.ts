import { MODELS } from "@/lib/pricing/catalog";

/** The newest date any list price was checked, written like "16 Dec 2026". */
export function lastChecked(): string {
  const newest = MODELS.map((m) => m.checked).sort().at(-1) ?? "";
  const d = new Date(`${newest}T00:00:00Z`);
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}

export const MODEL_COUNT = MODELS.length;
export const PROVIDER_COUNT = new Set(MODELS.map((m) => m.provider)).size;

/** "$0.10", "$8.00": list prices per million tokens always show cents. */
export function perM(n: number): string {
  return `$${n.toFixed(2)}`;
}
