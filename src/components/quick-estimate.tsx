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
    <div className="flex flex-wrap items-center gap-10 rounded-2xl bg-wash p-7 sm:p-10">
      <div className="min-w-0 flex-[1_1_320px]">
        <p className="lab">Try one workload</p>
        <h2 className="mt-3 text-[32px] leading-[1.1] tracking-[-0.02em]">Support chat on GPT-6.3 Astra</h2>
        <p className="mt-1.5 text-muted">3,000 tokens in, 400 out, 60% repeated prompt.</p>
        <label htmlFor={id} className="mt-7 flex justify-between text-sm">
          <span>Requests a month</span>
          <span className="num">{Math.round(shown).toLocaleString("en-US")}</span>
        </label>
        <input
          id={id}
          type="range"
          min={1000}
          max={500_000}
          step={1000}
          value={requests}
          onChange={(e) => setRequests(Number(e.target.value))}
          className="mt-3 w-full accent-[#0c0a08] dark:accent-[#e4f222]"
        />
      </div>
      <div className="grid min-w-0 flex-[1_1_320px] grid-cols-2 gap-3">
        <div className="card p-5">
          <p className="lab">Today</p>
          <p className="num mt-2 text-[28px] tracking-[-0.02em]">
            {usd(r.currentMonthly)}
            <span className="text-sm text-muted">/mo</span>
          </p>
        </div>
        <div className="card p-5">
          <p className="lab">On {r.recommended.name}</p>
          <p className="num mt-2 text-[28px] tracking-[-0.02em]">
            {usd(r.optimisedMonthly)}
            <span className="text-sm text-muted">/mo</span>
          </p>
        </div>
        <div className="card col-span-2 p-5" aria-live="polite">
          <p className="lab">You keep</p>
          <p className="num mt-2 text-[44px] leading-none tracking-[-0.03em]">
            <span className="hl">{usd(yearly)}</span>
            <span className="text-base text-muted"> a year</span>
          </p>
          <Link href="/estimate" className="ul mt-4 inline-flex items-center gap-1 text-sm">
            Get the full report <Icon name="ArrowRight" size={15} />
          </Link>
        </div>
      </div>
    </div>
  );
}
