import type { Metadata } from "next";
import { SiteFooter, SiteHeader } from "@/components/site-header";
import { ProxyClient } from "./proxy-client";

export const metadata: Metadata = {
  title: "Proxy: live cost per request",
  description: "Send your LLM calls through Tallymind to see spend per day and per model, and route easy requests to cheaper models.",
};

export default function ProxyPage() {
  return (
    <>
      <SiteHeader />
      <main id="main" className="mx-auto w-full max-w-4xl flex-1 px-5 py-10">
        <h1 className="text-3xl font-semibold tracking-tight">Live cost per request</h1>
        <p className="mt-2 text-muted">
          Point your app at the Tallymind proxy and see what every call costs. Your provider key goes with each request
          and is never stored. We log model, tokens, latency and cost, never prompts or answers.
        </p>
        <ProxyClient />
      </main>
      <SiteFooter />
    </>
  );
}
