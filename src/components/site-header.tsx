import Link from "next/link";
import { Icon } from "./icon";
import { ThemeToggle } from "./theme-toggle";

const LINKS = [
  { href: "/estimate", label: "Estimate" },
  { href: "/connect", label: "Connect" },
  { href: "/proxy", label: "Proxy" },
  { href: "/account", label: "Account" },
];

export function SiteHeader() {
  return (
    <header className="anim-up sticky top-3 z-40 isolate">
      <nav
        aria-label="Main"
        className="frost nav-shrink mx-auto mt-3 flex w-[calc(100%-40px)] max-w-[1136px] items-center 2xl:max-w-[1256px] justify-between gap-3 rounded-full border py-2 pl-5 pr-2 sm:w-[calc(100%-64px)]"
      >
        <Link href="/" className="text-[19px] font-semibold tracking-[-0.025em] text-foreground">
          Tallymind
        </Link>
        <div className="flex items-center gap-2 text-sm sm:gap-5">
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href} className="hidden text-foreground/75 transition-colors hover:text-foreground md:inline">
              {l.label}
            </Link>
          ))}
          <ThemeToggle />
          <Link href="/estimate" className="press hidden rounded-full bg-accent px-4 py-1.5 font-medium text-white sm:inline-block">
            Try it
          </Link>
          <details className="relative md:hidden">
            <summary
              aria-label="Menu"
              className="press flex h-11 w-11 cursor-pointer list-none items-center justify-center rounded-full border border-line bg-surface [&::-webkit-details-marker]:hidden"
            >
              <Icon name="Menu" size={17} />
            </summary>
            <div className="anim-up absolute right-0 mt-3 flex w-56 flex-col rounded-2xl border border-line bg-surface-2 p-2 text-base shadow-xl">
              {[{ href: "/", label: "Home" }, ...LINKS, { href: "/privacy", label: "Privacy" }].map((l) => (
                <Link key={l.href} href={l.href} className="flex min-h-11 items-center rounded-xl px-3 hover:bg-surface">
                  {l.label}
                </Link>
              ))}
            </div>
          </details>
        </div>
      </nav>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-line">
      <div className="shell flex flex-col gap-2 py-6 text-xs text-muted sm:flex-row sm:justify-between">
        <p>Tallymind · a free tool from Meterline (a fictional company for this project)</p>
        <p className="flex gap-4">
          <Link href="/privacy" className="hover:text-foreground">Privacy</Link>
          <Link href="/account" className="hover:text-foreground">Account</Link>
          <a href="https://github.com/Amaresh-Saravanan/tallymind/blob/main/PRICING_SOURCES.md" className="hover:text-foreground">
            Pricing sources
          </a>
        </p>
      </div>
    </footer>
  );
}
