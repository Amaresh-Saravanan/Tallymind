"use client";

import { useEffect, useRef, useState } from "react";

/** Types a sentence once it scrolls into view, then pops in the values read from it. */
export function TypeDemo({ text, chips }: { text: string; chips: string[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const [typed, setTyped] = useState(text.length);
  const [started, setStarted] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let timer = 0;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        io.disconnect();
        setStarted(true);
        setTyped(0);
        let i = 0;
        const step = () => {
          i += 1;
          setTyped(i);
          if (i < text.length) timer = window.setTimeout(step, 28 + Math.random() * 40);
        };
        timer = window.setTimeout(step, 300);
      },
      { threshold: 0.5 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      clearTimeout(timer);
    };
  }, [text]);

  const done = typed >= text.length;
  return (
    <div ref={ref}>
      <div className="min-h-[52px] rounded-2xl border border-line bg-surface-2 p-3.5 text-muted" aria-label={text}>
        <span aria-hidden>{text.slice(0, typed)}</span>
        {started && !done && <span aria-hidden className="ml-0.5 inline-block h-4 w-[2px] translate-y-0.5 animate-pulse bg-accent" />}
      </div>
      <div className="mt-3 flex min-h-[30px] flex-wrap gap-2">
        {done &&
          chips.map((t, i) => (
            <span
              key={t}
              className={`${started ? "pop" : ""} rounded-full bg-accent-soft px-2.5 py-1 text-[13px] text-link`}
              style={started ? { animationDelay: `${0.1 + i * 0.14}s` } : undefined}
            >
              {t}
            </span>
          ))}
      </div>
    </div>
  );
}
