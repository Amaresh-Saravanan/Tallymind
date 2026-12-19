"use client";

import { useEffect, useRef, useState } from "react";

export interface StoryStep {
  label: string;
  /** What this step takes off, in dollars a month. 0 for the first step. */
  cut: number;
  body: string;
}

/**
 * A pinned bill on the left that shrinks as each step on the right scrolls past.
 * Numbers are the example report's, labelled as made up.
 */
export function BillStory({ start, steps }: { start: number; steps: StoryStep[] }) {
  const [active, setActive] = useState(0);
  const refs = useRef<(HTMLLIElement | null)[]>([]);
  const totals = steps.reduce<number[]>((acc, s, i) => [...acc, (i ? acc[i - 1] : start) - s.cut], []);
  const [shown, setShown] = useState(start);
  const from = useRef(start);

  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) setActive(Number((e.target as HTMLElement).dataset.i));
        }
      },
      { rootMargin: "-45% 0px -45% 0px" },
    );
    refs.current.forEach((el) => el && io.observe(el));
    return () => io.disconnect();
  }, []);

  // Roll the big number to the active step's total.
  useEffect(() => {
    const to = totals[active];
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      setShown(to);
      from.current = to;
      return;
    }
    const a = from.current;
    const t0 = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const t = Math.min(1, Math.max(0, (now - t0) / 700));
      const v = a + (to - a) * (1 - Math.pow(1 - t, 3));
      setShown(v);
      if (t < 1) raf = requestAnimationFrame(tick);
      else from.current = to;
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      from.current = to;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active]);

  const pct = 100 * (totals[active] / start);

  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-20">
      <div className="sticky top-20 z-10 self-start lg:top-28">
        <div className="card card-static flex flex-col gap-6 p-5 sm:gap-10 sm:p-10">
          <div>
            <p className="text-sm text-muted">Monthly bill, example report with made-up numbers</p>
            <p aria-live="polite" className="num mt-2 text-[clamp(52px,10vw,136px)] font-semibold leading-none tracking-[-0.05em]">
              ${Math.round(shown).toLocaleString("en-US")}
            </p>
            <p className="mt-2 text-base text-muted sm:text-lg">
              after <span className="font-semibold text-foreground">{steps[active].label.toLowerCase()}</span>
            </p>
          </div>
          <div>
            <div className="h-3 overflow-hidden rounded-full bg-line/60">
              <div className="story-bar h-full rounded-full bg-accent" style={{ width: `${pct}%` }} />
            </div>
            <ol className="mt-4 flex gap-2" aria-hidden="true">
              {steps.map((s, i) => (
                <li key={s.label} className={`h-1.5 flex-1 rounded-full transition-colors duration-500 ${i <= active ? "bg-accent" : "bg-line"}`} />
              ))}
            </ol>
          </div>
        </div>
      </div>
      <ol className="flex flex-col gap-[38vh] py-[12vh] lg:gap-[28vh]">
        {steps.map((s, i) => (
          <li
            key={s.label}
            data-i={i}
            ref={(el) => {
              refs.current[i] = el;
            }}
            className={`story-step transition-opacity duration-500 ${i === active ? "opacity-100" : "opacity-35"}`}
          >
            <p className="num text-sm font-semibold text-link">{String(i + 1).padStart(2, "0")}</p>
            <h3 className="mt-2 text-[clamp(30px,3.4vw,48px)] font-semibold leading-tight tracking-[-0.03em]">{s.label}</h3>
            {s.cut > 0 && <p className="num mt-1 text-2xl font-semibold text-save">−${s.cut.toLocaleString("en-US")} a month</p>}
            <p className="mt-3 max-w-md text-lg text-muted">{s.body}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}
