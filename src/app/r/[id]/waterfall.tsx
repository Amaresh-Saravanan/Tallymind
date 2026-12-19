import type { Report } from "@/lib/engine/types";
import { LEVER_LABELS, usd } from "@/lib/ui/format";

const ORGANIC = ["downgrade", "routing", "caching", "batch"] as const;

/**
 * A horizontal waterfall from today's spend down to the optimised spend, one step per lever,
 * with Meterline's discount shown apart because it is a commercial offer, not an engineering change.
 * Drawn as plain HTML bars on the server, with a table behind it for screen readers.
 */
export function LeverWaterfall({ report }: { report: Report }) {
  type Row = { label: string; from: number; to: number; kind: "total" | "step" | "offer" };
  const rows: Row[] = [{ label: "Today", from: 0, to: report.currentMonthly, kind: "total" }];
  let level = report.currentMonthly;
  for (const lever of ORGANIC) {
    const saving = report.byLever[lever];
    rows.push({ label: LEVER_LABELS[lever], from: level - saving, to: level, kind: "step" });
    level -= saving;
  }
  rows.push({ label: "Optimised", from: 0, to: report.optimisedMonthly, kind: "total" });
  rows.push({
    label: LEVER_LABELS.commitment,
    from: report.withCommitmentMonthly,
    to: report.optimisedMonthly,
    kind: "offer",
  });

  const max = Math.max(report.currentMonthly, 1);
  const pctOf = (v: number) => (Math.max(0, v) / max) * 100;
  const fill = { total: "bg-muted", step: "bg-accent", offer: "bg-warn" } as const;

  return (
    <figure>
      {/* HTML rows rather than a fixed-size drawing, so labels stay readable on a phone. */}
      <div aria-hidden className="grid gap-3">
        {rows.map((r, i) => {
          const left = pctOf(Math.min(r.from, r.to));
          const width = Math.max(0.6, pctOf(Math.max(r.from, r.to)) - left);
          const amount = r.kind === "total" ? usd(r.to) : `−${usd(Math.abs(r.to - r.from))}`;
          const tone = r.label === "Optimised" ? "bg-save" : fill[r.kind];
          return (
            <div
              key={r.label}
              className="grid grid-cols-[92px_minmax(0,1fr)_72px] items-center gap-3 text-sm sm:grid-cols-[160px_minmax(0,1fr)_96px] sm:gap-4"
            >
              <span className={r.kind === "total" ? "font-medium" : "text-muted"}>{r.label}</span>
              <div className="relative h-3 rounded-full bg-line/60 sm:h-4">
                <div
                  className={`bar-grow on-scroll absolute inset-y-0 rounded-full ${tone}`}
                  style={{ left: `${left}%`, width: `${width}%`, animationDelay: `${0.15 + i * 0.1}s`, ["--r0" as string]: `${4 + i * 3}%` }}
                />
              </div>
              <span className={`num text-right ${r.kind === "total" ? "font-semibold" : "text-muted"}`}>{amount}</span>
            </div>
          );
        })}
      </div>
      <table className="sr-only">
        <caption>Monthly spend by step</caption>
        <tbody>
          {rows.map((r) => (
            <tr key={r.label}>
              <th scope="row">{r.label}</th>
              <td>{r.kind === "total" ? usd(r.to) : `saves ${usd(Math.abs(r.to - r.from))}`}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <figcaption className="mt-5 text-xs text-muted">
        Blue steps are changes you can make yourself. The orange step is Meterline&apos;s committed-capacity discount, assumed at 20%.
      </figcaption>
    </figure>
  );
}
