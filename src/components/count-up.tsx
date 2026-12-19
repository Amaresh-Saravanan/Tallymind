"use client";

import { useEffect, useState } from "react";
import { usd } from "@/lib/ui/format";

/** Rolls a dollar figure up from zero when the page opens. Reduced motion shows the figure at once. */
export function CountUp({ value, duration = 900 }: { value: number; duration?: number }) {
  const [shown, setShown] = useState(value);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || value <= 0) return;
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, Math.max(0, (now - start) / duration));
      setShown(value * (1 - Math.pow(1 - t, 3)));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame((now) => {
      setShown(0);
      tick(now);
    });
    return () => cancelAnimationFrame(raf);
  }, [value, duration]);

  return <span className="num">{usd(shown)}</span>;
}
