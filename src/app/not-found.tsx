import type { Metadata } from "next";
import Link from "next/link";
import { SiteFooter, SiteHeader } from "@/components/site-header";

export const metadata: Metadata = { title: "Page not found", robots: { index: false } };

/** Shown for unknown pages and for report links that don't exist, in the site's own look. */
export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <main id="main" className="page-enter shell flex-1 py-16 sm:py-24">
        <p className="text-sm text-muted">404</p>
        <h1 className="mt-2 text-[clamp(30px,4.2vw,44px)] font-semibold leading-tight tracking-[-0.025em]">
          We couldn&apos;t find that page.
        </h1>
        <p className="mt-3 max-w-xl text-lg text-muted">
          If you followed a report link, check that it was copied in full. Report links are ten characters after /r/.
        </p>
        <div className="mt-8 flex flex-wrap items-center gap-5">
          <Link href="/estimate" className="press inline-flex min-h-11 items-center rounded-full bg-accent px-6 font-medium text-white">
            Run an estimate
          </Link>
          <Link href="/" className="text-link underline">
            Go to the home page
          </Link>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
