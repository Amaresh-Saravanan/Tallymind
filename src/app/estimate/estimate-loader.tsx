"use client";

import dynamic from "next/dynamic";

/** The form reads saved state from localStorage, so it renders in the browser only. */
export const EstimateLoader = dynamic(() => import("./estimate-client").then((m) => m.EstimateClient), {
  ssr: false,
  loading: () => <p className="mt-8 text-muted">Loading the form…</p>,
});
