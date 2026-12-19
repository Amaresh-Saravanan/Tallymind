import type { Metadata } from "next";
import Link from "next/link";
import { SiteFooter, SiteHeader } from "@/components/site-header";

export const metadata: Metadata = {
  title: "What we store",
  description: "Exactly what Tallymind keeps, for how long, and how to delete it.",
};

const ROWS: [string, string, string][] = [
  ["Your workload numbers and the report", "So the report has its own link", "Kept; no email or company on it"],
  ["Email, company, role, spend band", "Only if you ask us to email the report or call you", "Kept until you ask us to delete it"],
  ["Uploaded usage files", "Read once to fill in the form", "Thrown away after reading"],
  ["Usage key (OpenAI or Anthropic)", "To sync your usage nightly", "Encrypted, never shown again, deleted in one click"],
  ["Synced usage totals", "To keep your report current", "Deleted with the key"],
  ["Proxy request logs", "Model, token counts, cost and latency per request", "Never your prompts or responses"],
  ["Your provider key on proxied calls", "Forwarded to the provider", "Never stored or logged"],
];

export default function PrivacyPage() {
  return (
    <>
      <SiteHeader />
      <main id="main" className="page-enter shell flex-1 py-10 sm:py-14">
        <h1 className="text-[clamp(30px,4.2vw,44px)] font-semibold leading-tight tracking-[-0.025em]">What we store</h1>
        <p className="mt-3 max-w-2xl text-lg text-muted">Tallymind keeps as little as it can. Here is all of it.</p>
        <div className="card card-static mt-8 overflow-x-auto px-5 py-2 sm:px-6">
          <table className="w-full text-left text-sm">
            <thead className="text-muted">
              <tr className="border-b border-line">
                <th scope="col" className="py-2 pr-4 font-medium">What</th>
                <th scope="col" className="py-2 pr-4 font-medium">Why</th>
                <th scope="col" className="py-2 font-medium">How long</th>
              </tr>
            </thead>
            <tbody>
              {ROWS.map(([what, why, kept]) => (
                <tr key={what} className="border-b border-line align-top last:border-0">
                  <th scope="row" className="py-3 pr-4 font-medium">{what}</th>
                  <td className="py-3 pr-4 text-muted">{why}</td>
                  <td className="py-3">{kept}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <h2 className="mt-10 text-xl font-semibold">Deleting your data</h2>
        <p className="mt-2 max-w-3xl text-muted">
          Verify your email on the <Link href="/account" className="underline">account page</Link> to see and delete your
          usage keys, synced usage and proxy keys. Each has its own delete button.
        </p>
        <h2 className="mt-8 text-xl font-semibold">Limits that protect you</h2>
        <p className="mt-2 max-w-3xl text-muted">
          The plain-words intake uses an AI model with a hard daily spending cap, and every endpoint is rate limited per
          visitor. No secret ever reaches your browser.
        </p>
      </main>
      <SiteFooter />
    </>
  );
}
