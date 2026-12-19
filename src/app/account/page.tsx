import type { Metadata } from "next";
import { Suspense } from "react";
import { SiteFooter, SiteHeader } from "@/components/site-header";
import { AccountClient } from "./account-client";

export const metadata: Metadata = {
  title: "Your account",
  description: "See and delete everything Tallymind keeps for your email: usage keys, synced usage and proxy keys.",
  robots: { index: false },
};

export default function AccountPage() {
  return (
    <>
      <SiteHeader />
      <main id="main" className="page-enter shell flex-1 py-10 sm:py-14">
        <h1 className="text-[clamp(30px,4.2vw,44px)] font-semibold leading-tight tracking-[-0.025em]">Your account</h1>
        <p className="mt-3 max-w-2xl text-lg text-muted">Everything Tallymind keeps for your email, with a delete button next to each item.</p>
        <Suspense fallback={<p className="mt-8 text-muted">Loading…</p>}>
          <AccountClient />
        </Suspense>
      </main>
      <SiteFooter />
    </>
  );
}
