import Link from "next/link";

export function SiteHeader() {
  return (
    <header className="border-b border-line">
      <nav
        aria-label="Main"
        className="mx-auto flex max-w-5xl items-center justify-between px-5 py-4"
      >
        <Link href="/" className="text-lg font-semibold tracking-tight">
          Tally<span className="text-accent">mind</span>
        </Link>
        <div className="flex items-center gap-5 text-sm text-muted">
          <Link href="/estimate" className="hover:text-foreground">Estimate</Link>
          <Link href="/connect" className="hidden hover:text-foreground sm:inline">Connect</Link>
          <Link href="/proxy" className="hidden hover:text-foreground sm:inline">Proxy</Link>
        </div>
      </nav>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-line">
      <div className="mx-auto flex max-w-5xl flex-col gap-2 px-5 py-6 text-sm text-muted sm:flex-row sm:justify-between">
        <p>Tallymind is a free tool from Meterline (a fictional company for this project).</p>
        <p className="flex gap-4">
          <Link href="/privacy" className="hover:text-foreground">Privacy</Link>
          <Link href="/account" className="hover:text-foreground">Account</Link>
          <a
            href="https://github.com/Amaresh-Saravanan/tallymind/blob/main/PRICING_SOURCES.md"
            className="hover:text-foreground"
          >
            Pricing sources
          </a>
        </p>
      </div>
    </footer>
  );
}
