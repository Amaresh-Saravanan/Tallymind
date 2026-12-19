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
      <main id="main" className="page-enter shell flex-1 py-10 sm:py-14">
        <h1 className="text-[clamp(30px,4.2vw,44px)] font-semibold leading-tight tracking-[-0.025em]">Live cost per request</h1>
        <p className="mt-3 max-w-2xl text-lg text-muted">
          Point your app at the Tallymind proxy and see what every call costs. Your provider key goes with each request
          and is never stored. We log model, tokens, latency and cost, never prompts or answers.
        </p>
        <ProxyClient />
      </main>
      <SiteFooter next={{ href: "/account", label: "Account" }} />
    </>
  );
}
