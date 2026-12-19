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
      <main id="main" className="mx-auto w-full max-w-3xl flex-1 px-5 py-10">
        <h1 className="anim-up text-[clamp(36px,5vw,48px)] leading-[1.05] tracking-[-0.03em]">Your account</h1>
        <p className="mt-2 text-muted">Everything Tallymind keeps for your email, with a delete button next to each item.</p>
        <Suspense fallback={<p className="mt-8 text-muted">Loading…</p>}>
          <AccountClient />
        </Suspense>
      </main>
      <SiteFooter />
    </>
  );
}
