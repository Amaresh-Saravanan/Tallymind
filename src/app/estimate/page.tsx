import type { Metadata } from "next";
import { Suspense } from "react";
import { SiteFooter, SiteHeader } from "@/components/site-header";
import { EstimateLoader } from "./estimate-loader";

export const metadata: Metadata = {
  title: "Estimate your savings",
  description: "Describe your LLM workload and see what you could save. Free, no sign-up.",
};

export default function EstimatePage() {
  return (
    <>
      <SiteHeader />
      <main id="main" className="page-enter shell flex-1 py-10 sm:py-14">
        <h1 className="text-[clamp(30px,4.2vw,44px)] font-semibold leading-tight tracking-[-0.025em]">Estimate your savings</h1>
        <p className="mt-3 max-w-2xl text-lg text-muted">
          Add one line per workload. Nothing is saved until you press See my savings.
        </p>
        <Suspense fallback={<p className="mt-8 text-muted">Loading the form…</p>}>
          <EstimateLoader />
        </Suspense>
      </main>
      <SiteFooter next={{ href: "/connect", label: "Connect" }} />
    </>
  );
}
