import { MODELS } from "@/lib/pricing/catalog";

const money = (n: number) => `$${n < 1 ? n.toFixed(2) : n % 1 ? n.toFixed(2) : n}`;

function Row({ reverse }: { reverse?: boolean }) {
  const list = reverse ? [...MODELS].reverse() : MODELS;
  return (
    <ul className={`ribbon-row ${reverse ? "ribbon-rev" : ""}`} aria-hidden="true">
      {[...list, ...list].map((m, i) => (
        <li key={`${m.id}-${i}`} className="ribbon-chip">
          <span className="font-semibold">{m.name}</span>
          <span className="num text-muted">
            {money(m.inputPerM)} in, {money(m.outputPerM)} out
          </span>
        </li>
      ))}
    </ul>
  );
}

/** Two rows of real list prices that slide sideways as the page scrolls (no looping). */
export function PriceRibbon() {
  return (
    <section aria-label="List prices per 1M tokens" className="ribbon relative left-1/2 w-screen -translate-x-1/2 overflow-hidden py-6">
      <Row />
      <Row reverse />
      <p className="shell mt-3 text-[13px] text-muted">List prices per 1M tokens, checked {MODELS[0].checked}.</p>
    </section>
  );
}
