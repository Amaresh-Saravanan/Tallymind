/**
 * Fine flowing lines, a light stand-in for a full-screen video background.
 * Paths are computed once at build time; the SVG is static and decorative.
 */
function paths(count: number, seed: number) {
  const out: string[] = [];
  for (let i = 0; i < count; i++) {
    const t = i / (count - 1);
    const wob = Math.sin((i + seed) * 1.7) * 40;
    const y0 = 980 - t * 520 + wob;
    const y1 = 760 - t * 900 + wob * 1.5;
    const y2 = 260 + t * 420 - wob;
    const y3 = -60 + t * 700 + wob * 0.5;
    out.push(`M-80 ${y0.toFixed(1)} C 380 ${y1.toFixed(1)}, 900 ${y2.toFixed(1)}, 1540 ${y3.toFixed(1)}`);
  }
  return out;
}

const A = paths(34, 1);
const B = paths(18, 7);

export function FlowLines({ className = "" }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 1440 900"
      preserveAspectRatio="xMidYMid slice"
      className={className}
    >
      <g fill="none" stroke="currentColor" strokeWidth="1" vectorEffect="non-scaling-stroke">
        {A.map((d) => (
          <path key={d} d={d} opacity="0.55" />
        ))}
      </g>
      <g fill="none" stroke="currentColor" strokeWidth="1.5" vectorEffect="non-scaling-stroke" transform="translate(0 40) scale(1 0.92)">
        {B.map((d) => (
          <path key={d} d={d} opacity="0.35" />
        ))}
      </g>
    </svg>
  );
}
