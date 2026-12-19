"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { analyseLine } from "@/lib/engine/calculate";
import { usd } from "@/lib/ui/format";
import { Icon } from "./icon";

const base = {
  id: "quick",
  modelId: "gpt-6.3-astra",
  avgInputTokens: 3000,
  avgOutputTokens: 400,
  task: "chat",
  quality: "good-enough",
  cachedPrefixShare: 0.6,
  deferrableShare: 0,
} as const;

/** One slider on the home page. The numbers come from the real engine and roll to each new value. */
export function QuickEstimate() {
  const id = useId();
  const [requests, setRequests] = useState(40_000);
  const [shown, setShown] = useState(40_000);
  const shownRef = useRef(40_000);

  useEffect(() => {
    const from = shownRef.current;
    if (from === requests) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const raf = requestAnimationFrame(() => {
        shownRef.current = requests;
        setShown(requests);
      });
      return () => cancelAnimationFrame(raf);
    }
    const start = performance.now();
    let raf = 0;
    const step = (now: number) => {
      const p = Math.min(1, (now - start) / 450);
      const v = from + (requests - from) * (1 - Math.pow(1 - p, 3));
      shownRef.current = v;
      setShown(v);
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [requests]);

  const r = analyseLine({ ...base, requestsPerMonth: Math.max(1, Math.round(shown)) });
  const yearly = (r.currentMonthly - r.optimisedMonthly) * 12;

  return (
    <div className="card anim-zoom p-5 sm:p-8 [animation-delay:.35s]">
      <div className="flex items-center justify-between">
        <p className="font-semibold">Quick estimate</p>
        <span className="rounded-full border border-line bg-surface-2 px-2.5 py-0.5 text-xs text-muted">Example</span>
      </div>
      <p className="mt-1 text-sm text-muted">Support chat on GPT-6.3 Astra</p>
      <label htmlFor={id} className="mt-6 flex justify-between text-sm text-muted">
        <span>Requests a month</span>
        <span className="num font-semibold text-foreground">{requests.toLocaleString("en-US")}</span>
      </label>
      <input
        id={id}
        type="range"
        min={1000}
        max={500_000}
        step={1000}
        value={requests}
        onChange={(e) => setRequests(Number(e.target.value))}
        className="range mt-4"
        style={{ ["--fill" as string]: `${((requests - 1000) / (500_000 - 1000)) * 100}%` }}
      />
      <div className="mt-6 grid grid-cols-2 gap-2.5 sm:gap-3">
        <div className="min-w-0 rounded-2xl border border-line bg-surface-2 p-3 sm:p-3.5">
          <p className="text-[13px] text-muted">Today</p>
          <p className="num text-[clamp(17px,5vw,24px)] font-semibold">{usd(r.currentMonthly)}<span className="text-[0.7em] font-medium text-muted">/mo</span></p>
        </div>
        <div className="min-w-0 rounded-2xl border border-line bg-surface-2 p-3 sm:p-3.5">
          <p className="text-[13px] text-muted">Optimised</p>
          <p className="num text-[clamp(17px,5vw,24px)] font-semibold">{usd(r.optimisedMonthly)}<span className="text-[0.7em] font-medium text-muted">/mo</span></p>
        </div>
      </div>
      <p className="mt-5 text-sm text-muted">You could save</p>
      <p className="num text-[clamp(34px,9vw,48px)] font-semibold leading-tight tracking-[-0.03em]">
        <span className="text-gradient-save">
        {usd(yearly)}</span>
        <span className="text-[17px] font-medium text-muted"> a year</span>
      </p>
      <Link href="/estimate" className="press mt-5 inline-flex min-h-11 items-center gap-2 rounded-full bg-accent px-5 font-medium text-white">
        Get the full report <Icon name="ArrowRight" size={18} />
      </Link>
    </div>
  );
}
