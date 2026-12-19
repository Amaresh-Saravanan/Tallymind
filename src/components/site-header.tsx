import Link from "next/link";
import { lastChecked, PROVIDER_COUNT } from "@/lib/ui/prices-meta";
import { Icon } from "./icon";
import { ThemeToggle } from "./theme-toggle";

const SOURCES = "https://github.com/Amaresh-Saravanan/tallymind/blob/main/PRICING_SOURCES.md";

const LINKS = [
  { href: "/estimate", label: "Estimate" },
  { href: "/connect", label: "Connect" },
  { href: "/proxy", label: "Proxy" },
  { href: "/account", label: "Account" },
];

export function SiteHeader() {
  return (
    <>
      <div className="flex h-10 items-center justify-center border-b border-line bg-surface px-4 text-[13px] text-muted">
        <p>
          List prices checked {lastChecked()} across {PROVIDER_COUNT} providers.{" "}
          <a href={SOURCES} className="ul text-foreground">
            Sources
          </a>
        </p>
      </div>
      <header className="frost sticky top-0 z-20 border-b">
        <nav aria-label="Main" className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-4 px-5 sm:px-8">
          <Link href="/" className="text-[20px] tracking-[-0.02em] text-foreground">
            Tallymind
          </Link>
          <div className="hidden items-center gap-7 text-sm md:flex">
            {LINKS.map((l) => (
              <Link key={l.href} href={l.href} className="text-muted transition-colors hover:text-foreground">
                {l.label}
              </Link>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Link
              href="/estimate"
              className="press hidden h-10 items-center rounded-md bg-accent px-4 text-sm font-medium text-accent-ink sm:inline-flex"
            >
              Estimate
            </Link>
            <details className="relative md:hidden">
              <summary
                aria-label="Menu"
                className="press flex h-10 w-10 cursor-pointer list-none items-center justify-center rounded-md hover:bg-wash [&::-webkit-details-marker]:hidden"
              >
                <Icon name="Menu" size={18} />
              </summary>
              <div className="anim-up absolute right-0 mt-2 flex w-52 flex-col rounded-2xl border border-line bg-surface p-2 shadow-xl">
                {[{ href: "/", label: "Home" }, ...LINKS, { href: "/privacy", label: "Privacy" }].map((l) => (
                  <Link key={l.href} href={l.href} className="rounded-lg px-3 py-2.5 hover:bg-wash">
                    {l.label}
                  </Link>
                ))}
              </div>
            </details>
          </div>
        </nav>
      </header>
    </>
  );
}

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-line">
      <div className="mx-auto flex max-w-[1200px] flex-col gap-3 px-5 py-7 text-[13px] text-muted sm:flex-row sm:justify-between sm:px-8">
        <p>Tallymind, a free tool from Meterline (a fictional company for this project)</p>
        <p className="flex gap-5">
          <Link href="/privacy" className="hover:text-foreground">Privacy</Link>
          <Link href="/account" className="hover:text-foreground">Account</Link>
          <a href={SOURCES} className="hover:text-foreground">Pricing sources</a>
        </p>
      </div>
    </footer>
  );
}
