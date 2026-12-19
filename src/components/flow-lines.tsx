/**
 * Fine flowing lines, a light stand-in for a full-screen video background.
 * Paths are computed once at build time; the SVG is static and decorative.
 */
function paths(count: number, phase: number, spread: number, base: number) {
  const out: string[] = [];
  for (let i = 0; i < count; i++) {
    const o = i * spread;
    const w = Math.sin(i * 0.45 + phase) * 26;
    // One wave shape, offset per line, so the lines run side by side like silk.
    out.push(
      `M-120 ${(base + o).toFixed(1)} C 300 ${(base - 380 + o * 0.6 + w).toFixed(1)}, 760 ${(base + 260 + o * 1.25 - w).toFixed(1)}, 1560 ${(base - 300 + o * 0.85 + w).toFixed(1)}`,
    );
  }
  return out;
}

const A = paths(36, 0, 11, 360);
const B = paths(16, 2.2, 19, 620);

export function FlowLines({ className = "" }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 1440 900"
      preserveAspectRatio="xMidYMid slice"
      className={className}
    >
      <g fill="none" stroke="currentColor" strokeWidth="1">
        {A.map((d, i) => (
          <path key={d} d={d} opacity="0.55" pathLength={1} style={{ ["--i" as string]: i }} />
        ))}
      </g>
      <g fill="none" stroke="currentColor" strokeWidth="1.5">
        {B.map((d, i) => (
          <path key={d} d={d} opacity="0.35" pathLength={1} style={{ ["--i" as string]: i + 6 }} />
        ))}
      </g>
    </svg>
  );
}
