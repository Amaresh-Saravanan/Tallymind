"use client";

import { useEffect, useRef, useState } from "react";
import { FlowLines } from "./flow-lines";
import { SPLASH_KEY } from "./splash-script";

const COUNT_MS = 900;
const OUT_MS = 1000;

export function Splash() {
  const [pct, setPct] = useState(0);
  const [leaving, setLeaving] = useState(false);
  const done = useRef(false);

  useEffect(() => {
    const root = document.documentElement;
    if (root.dataset.splash !== "1") return;
    try {
      sessionStorage.setItem(SPLASH_KEY, "1");
    } catch {}

    let raf = 0;
    let outTimer = 0;
    const finish = () => {
      if (done.current) return;
      done.current = true;
      cancelAnimationFrame(raf);
      setPct(100);
      setLeaving(true);
      // Let the page's entrance animations start as the splash lifts.
      delete root.dataset.splash;
      root.dataset.splashOut = "1";
      root.dataset.splashed = "1";
      outTimer = window.setTimeout(() => delete root.dataset.splashOut, OUT_MS);
    };

    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, Math.max(0, (now - start) / COUNT_MS));
      setPct(Math.round(100 * (1 - Math.pow(1 - t, 3))));
      if (t < 1) raf = requestAnimationFrame(tick);
      else finish();
    };
    raf = requestAnimationFrame(tick);

    const skip = () => finish();
    window.addEventListener("pointerdown", skip, { once: true });
    window.addEventListener("keydown", skip, { once: true });
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(outTimer);
      window.removeEventListener("pointerdown", skip);
      window.removeEventListener("keydown", skip);
    };
  }, []);

  return (
    <div aria-hidden="true" className={`splash ${leaving ? "splash-leave" : ""}`}>
      <FlowLines className="splash-lines" />
      <div className="splash-row">
        <p className="text-[clamp(22px,3vw,32px)] font-semibold tracking-[-0.03em]">Tallymind</p>
        <p className="num text-[clamp(56px,10vw,128px)] font-semibold leading-none tracking-[-0.05em]">
          {String(pct).padStart(3, "0")}%
        </p>
      </div>
      <div className="splash-bar" style={{ transform: `scaleX(${pct / 100})` }} />
    </div>
  );
}
