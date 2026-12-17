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
      <main id="main" className="mx-auto w-full max-w-3xl flex-1 px-5 py-10">
        <h1 className="text-3xl font-semibold tracking-tight">Track your real usage</h1>
        <p className="mt-2 text-muted">
          Connect your provider account and Tallymind pulls the last 30 days, builds a report from real numbers, then
          checks again every night.
        </p>
        <Suspense fallback={<p className="mt-8 text-muted">Loading…</p>}>
          <ConnectClient />
        </Suspense>
      </main>
      <SiteFooter />
    </>
  );
}
