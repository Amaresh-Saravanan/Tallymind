/**
 * The orange light band behind the Ember hero, after Watermelon UI's Hero 40.
 * Drawn in SVG so it needs no image or package; decorative only.
 */
export function EmberGlow({ className = "", id = "ember" }: { className?: string; id?: string }) {
  const band = "M500 -80 C330 160 680 330 520 520 S560 860 760 1000";
  return (
    <svg aria-hidden="true" className={className} viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice">
      <defs>
        <filter id={`${id}-soft`} filterUnits="userSpaceOnUse" x="-600" y="-600" width="2640" height="2100">
          <feGaussianBlur stdDeviation="70" />
        </filter>
        <filter id={`${id}-mid`} filterUnits="userSpaceOnUse" x="-600" y="-600" width="2640" height="2100">
          <feGaussianBlur stdDeviation="26" />
        </filter>
        <filter id={`${id}-core`} filterUnits="userSpaceOnUse" x="-600" y="-600" width="2640" height="2100">
          <feGaussianBlur stdDeviation="12" />
        </filter>
        <radialGradient id={`${id}-orb`} cx="0.62" cy="0.55" r="0.55">
          <stop offset="0" stopColor="#ea580c" stopOpacity="0.32" />
          <stop offset="1" stopColor="#ea580c" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="1440" height="900" fill={`url(#${id}-orb)`} />
      <path d={band} fill="none" stroke="#c2410c" strokeWidth="300" strokeLinecap="round" opacity="0.55" filter={`url(#${id}-soft)`} />
      <path d={band} fill="none" stroke="#f97316" strokeWidth="96" strokeLinecap="round" opacity="0.85" filter={`url(#${id}-mid)`} />
      <path d={band} fill="none" stroke="#ffc58f" strokeWidth="18" strokeLinecap="round" opacity="0.5" filter={`url(#${id}-core)`} />
    </svg>
  );
}
