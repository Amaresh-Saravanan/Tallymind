import type { Metadata } from "next";
import { Suspense } from "react";
import { SiteFooter, SiteHeader } from "@/components/site-header";
import { ConnectClient } from "./connect-client";

export const metadata: Metadata = {
  title: "Track your real usage",
  description: "Connect an OpenAI or Anthropic usage key and get a savings report from your real numbers every week.",
};

export default function ConnectPage() {
  return (
    <>
      <SiteHeader />
      <main id="main" className="page-enter shell flex-1 py-10 sm:py-14">
        <h1 className="text-[clamp(30px,4.2vw,44px)] font-semibold leading-tight tracking-[-0.025em]">Track your real usage</h1>
        <p className="mt-3 max-w-2xl text-lg text-muted">
          Connect your provider account and Tallymind pulls the last 30 days, builds a report from real numbers, then
          checks again every night.
        </p>
        <Suspense fallback={<p className="mt-8 text-muted">Loading…</p>}>
          <ConnectClient />
        </Suspense>
      </main>
      <SiteFooter next={{ href: "/proxy", label: "Proxy" }} />
    </>
  );
}
