import { ImageResponse } from "next/og";
import { loadPublicReport } from "@/lib/reports/load";
import { usd } from "@/lib/ui/format";

export const alt = "Tallymind savings report";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** Share image: wordmark, yearly saving in large type, and the biggest single change. No email or company. */
export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const report = await loadPublicReport(id);
  const r = report?.result;
  const top = r?.lines.slice().sort((a, b) => b.currentMonthly - b.optimisedMonthly - (a.currentMonthly - a.optimisedMonthly))[0];
  const headline = !r ? "LLM cost report" : r.annualSaving > 0 ? `Save ${usd(r.annualSaving)} a year` : "Already efficient";
  const sub = !r
    ? "Find cheaper models and pricing levers for your LLM API bill."
    : top && top.current.id !== top.recommended.id
      ? `Biggest change: ${top.current.name} to ${top.recommended.name}`
      : `Today ${usd(r.currentMonthly)} a month, optimised ${usd(r.optimisedMonthly)} a month`;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 72,
          background: "#ffffff",
          color: "#0f172a",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", fontSize: 36, fontWeight: 700 }}>Tallymind</div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", fontSize: 96, fontWeight: 700, color: "#0f766e", letterSpacing: -2 }}>{headline}</div>
          <div style={{ display: "flex", fontSize: 36, color: "#475569", marginTop: 16 }}>{sub}</div>
        </div>
        <div style={{ display: "flex", fontSize: 24, color: "#475569" }}>
          Prices from official provider pages. Maths you can check.
        </div>
      </div>
    ),
    size,
  );
}
