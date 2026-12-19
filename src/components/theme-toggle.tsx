"use client";

import { useSyncExternalStore } from "react";
import { Icon } from "./icon";

import { THEME_KEY as KEY } from "./theme-script";

function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  return () => observer.disconnect();
}
const isDark = () => document.documentElement.classList.contains("dark");

/** Light and dark switch. The new theme spreads out from the button where the browser supports it. */
export function ThemeToggle() {
  const dark = useSyncExternalStore(subscribe, isDark, () => false);

  function flip(event: React.MouseEvent<HTMLButtonElement>) {
    const next = !isDark();
    const apply = () => {
      document.documentElement.classList.toggle("dark", next);
      try {
        localStorage.setItem(KEY, next ? "dark" : "light");
      } catch {
        // Private mode: the choice lasts for this page only.
      }
    };
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!document.startViewTransition || reduce) {
      apply();
      return;
    }
    const root = document.documentElement.style;
    root.setProperty("--vx", `${event.clientX}px`);
    root.setProperty("--vy", `${event.clientY}px`);
    document.startViewTransition(apply);
  }

  return (
    <button
      type="button"
      onClick={flip}
      aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
      className="press inline-flex h-11 w-11 items-center sm:h-9 sm:w-9 justify-center rounded-full border border-line bg-surface text-foreground"
    >
      <Icon name={dark ? "Sun" : "Moon"} size={17} />
    </button>
  );
}
