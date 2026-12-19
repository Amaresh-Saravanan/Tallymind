/**
 * The orange light band behind the Ember hero, after Watermelon UI's Hero 40.
 * Drawn in SVG so it needs no image or package; decorative only.
 */
export function EmberGlow({ className = "", id = "ember" }: { className?: string; id?: string }) {
  const band = "M640 -80 C470 160 820 330 660 520 S700 860 900 1000";
  return (
    <svg aria-hidden="true" className={className} viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice">
      <defs>
        <filter id={`${id}-soft`} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="70" />
        </filter>
        <filter id={`${id}-mid`} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="26" />
        </filter>
        <filter id={`${id}-core`} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="7" />
        </filter>
        <radialGradient id={`${id}-orb`} cx="0.62" cy="0.55" r="0.55">
          <stop offset="0" stopColor="#ea580c" stopOpacity="0.32" />
          <stop offset="1" stopColor="#ea580c" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="1440" height="900" fill={`url(#${id}-orb)`} />
      <path d={band} fill="none" stroke="#c2410c" strokeWidth="300" strokeLinecap="round" opacity="0.55" filter={`url(#${id}-soft)`} />
      <path d={band} fill="none" stroke="#f97316" strokeWidth="96" strokeLinecap="round" opacity="0.85" filter={`url(#${id}-mid)`} />
      <path d={band} fill="none" stroke="#ffd2a1" strokeWidth="16" strokeLinecap="round" opacity="0.9" filter={`url(#${id}-core)`} />
    </svg>
  );
}
