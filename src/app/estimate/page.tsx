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
      <main id="main" className="mx-auto w-full max-w-4xl flex-1 px-5 py-10">
        <h1 className="anim-up text-[clamp(36px,5vw,48px)] leading-[1.05] tracking-[-0.03em]">Estimate your savings</h1>
        <p className="mt-2 text-muted">
          Add one line per workload. Nothing is saved until you press See my savings.
        </p>
        <Suspense fallback={<p className="mt-8 text-muted">Loading the form…</p>}>
          <EstimateLoader />
        </Suspense>
      </main>
      <SiteFooter />
    </>
  );
}
