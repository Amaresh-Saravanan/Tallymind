import type { Report } from "@/lib/engine/types";
import { LEVER_LABELS, usd } from "@/lib/ui/format";

const ORGANIC = ["downgrade", "routing", "caching", "batch"] as const;

/**
 * A horizontal waterfall from today's spend down to the optimised spend, one step per lever,
 * with Meterline's discount shown apart because it is a commercial offer, not an engineering change.
 * Drawn as plain SVG on the server, with a table behind it for screen readers.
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
  const labelW = 170, valueW = 90, barW = 760 - labelW - valueW - 24, rowH = 34;
  const x = (v: number) => labelW + (Math.max(0, v) / max) * barW;
  const height = rows.length * rowH + 16;
  const fill = { total: "var(--muted)", step: "var(--foreground)", offer: "none" } as const;

  return (
    <figure>
      <svg viewBox={`0 0 760 ${height}`} role="img" aria-label="How each saving lever lowers your monthly spend" className="w-full">
        {rows.map((r, i) => {
          const y = 8 + i * rowH;
          const left = x(Math.min(r.from, r.to));
          const w = Math.max(1, x(Math.max(r.from, r.to)) - left);
          const amount = r.kind === "total" ? usd(r.to) : `−${usd(Math.abs(r.to - r.from))}`;
          return (
            <g key={r.label}>
              <text x={0} y={y + 20} fontSize={13} fill="var(--foreground)">{r.label}</text>
              <rect
                x={left}
                y={y + 6}
                width={w}
                height={20}
                rx={3}
                fill={r.label === "Optimised" ? "var(--accent)" : fill[r.kind]}
                stroke={r.kind === "offer" ? "var(--muted)" : "none"}
                strokeDasharray={r.kind === "offer" ? "4 3" : undefined}
                className="bar-grow on-scroll"
                style={{ transformBox: "fill-box", animationDelay: `${0.15 + i * 0.1}s`, ["--r0" as string]: `${4 + i * 3}%` }}
              />
              <text x={760} y={y + 20} fontSize={13} textAnchor="end" fill="var(--muted)" className="num">{amount}</text>
            </g>
          );
        })}
      </svg>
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
      <figcaption className="mt-2 text-xs text-muted">
        Solid steps are changes you can make yourself. The dashed step is Meterline&apos;s committed-capacity discount, assumed at 20%.
      </figcaption>
    </figure>
  );
}
