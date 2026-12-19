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
    <header className="sticky top-3 z-20 px-3">
      <nav
        aria-label="Main"
        className="frost anim-up mx-auto mt-3 flex max-w-[980px] items-center justify-between gap-3 rounded-full border py-2 pl-5 pr-2"
      >
        <Link href="/" className="text-[19px] font-semibold tracking-[-0.025em] text-foreground">
          Tallymind
        </Link>
        <div className="flex items-center gap-5 text-sm">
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
              className="press flex h-9 w-9 cursor-pointer list-none items-center justify-center rounded-full border border-line bg-surface [&::-webkit-details-marker]:hidden"
            >
              <Icon name="Menu" size={17} />
            </summary>
            <div className="anim-up absolute right-0 mt-2 flex w-48 flex-col rounded-2xl border border-line bg-surface-2 p-2 shadow-xl">
              {[{ href: "/", label: "Home" }, ...LINKS, { href: "/privacy", label: "Privacy" }].map((l) => (
                <Link key={l.href} href={l.href} className="rounded-xl px-3 py-2.5 hover:bg-surface">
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
      <div className="mx-auto flex max-w-5xl flex-col gap-2 px-5 py-6 text-xs text-muted sm:flex-row sm:justify-between">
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
