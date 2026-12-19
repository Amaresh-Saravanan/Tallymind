"use client";

import { useEffect, useRef, useState } from "react";

const fmt = (v: number) => `$${Math.round(v).toLocaleString("en-US")}`;

/**
 * Counts a dollar figure up from zero the first time it scrolls into view.
 * Shows the final figure straight away for reduced motion and before the script runs.
 */
export function CountOnView({
  value,
  prefix = "",
  duration = 1200,
  delay = 0,
  className,
}: {
  value: number;
  prefix?: string;
  duration?: number;
  delay?: number;
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const [shown, setShown] = useState(value);

  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    let timer = 0;
    const run = () => {
      const start = performance.now();
      const tick = (now: number) => {
        const t = Math.min(1, Math.max(0, (now - start) / duration));
        setShown(value * (1 - Math.pow(1 - t, 3)));
        if (t < 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    };
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        io.disconnect();
        setShown(0);
        timer = window.setTimeout(run, delay);
      },
      { threshold: 0.4 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      clearTimeout(timer);
      cancelAnimationFrame(raf);
    };
  }, [value, duration, delay]);

  return (
    <span ref={ref} className={className}>
      {prefix}
      {fmt(shown)}
    </span>
  );
}
