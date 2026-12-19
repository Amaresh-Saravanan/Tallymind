import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { SiteFooter, SiteHeader } from "@/components/site-header";
import type { LineResult } from "@/lib/engine/types";
import { appUrl } from "@/lib/http";
import { loadPublicReport, type PublicReport } from "@/lib/reports/load";
import { LEVER_LABELS, QUALITY_LABELS, TASK_LABELS, TIER_LABELS, count, pct, usd } from "@/lib/ui/format";
import { SaveReport, ShareRow } from "./report-actions";
import { LeverWaterfall } from "./waterfall";
import { CountUp } from "@/components/count-up";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const report = await loadPublicReport(id);
  if (!report) return { title: "Report not found" };
  const r = report.result;
  const title = r.annualSaving > 0 ? `Save ${usd(r.annualSaving)} a year on LLM APIs` : "This LLM setup is already efficient";
  const description = `Spend today ${usd(r.currentMonthly)} a month; optimised ${usd(r.optimisedMonthly)} a month. Worked out by Tallymind.`;
  return {
    title,
    description,
    openGraph: { title, description, type: "article", url: `${appUrl()}/r/${id}` },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default function ReportPage({ params }: Props) {
  return (
    <>
      <SiteHeader />
      <main id="main" className="page-enter shell flex-1 py-10 sm:py-14">
        <Suspense fallback={<p className="text-muted">Loading your report…</p>}>
          <ReportBody params={params} />
        </Suspense>
      </main>
      <SiteFooter />
    </>
  );
}

async function ReportBody({ params }: Props) {
  const { id } = await params;
  const report = await loadPublicReport(id);
  if (!report) notFound();
  const r = report.result;
  const url = `${appUrl()}/r/${report.id}`;
  const shareText =
    r.annualSaving > 0
      ? `Tallymind says we could save ${usd(r.annualSaving)} a year on our LLM API bill.`
      : "Tallymind says our LLM API setup is already efficient.";

  return (
    <>
        <p className="text-sm text-muted">
          Report {report.id} · prices checked {report.priceChecked}
        </p>
        <h1 className="mt-2 max-w-4xl text-[clamp(28px,4vw,44px)] font-semibold leading-tight tracking-[-0.025em]">{headline(report)}</h1>

        <dl className="mt-8 grid gap-4 sm:grid-cols-3">
          <Stat label="Today" value={usd(r.currentMonthly)} note="per month" order={0} />
          <Stat label="Optimised" value={usd(r.optimisedMonthly)} note="per month" order={1} />
          <Stat label="You could save" value={<CountUp value={r.annualSaving} />} note="per year" accent order={2} />
        </dl>

        <section aria-labelledby="levers" className="mt-12">
          <h2 id="levers" className="text-2xl font-semibold tracking-[-0.02em]">Where the saving comes from</h2>
          <div className="mt-4 card card-static p-5 sm:p-7">
            <LeverWaterfall report={r} />
          </div>
        </section>

        <section aria-labelledby="cta" className="card card-static relative mt-12 overflow-hidden p-6 sm:p-8">
          <CallToAction report={report} />
        </section>

        <section aria-labelledby="lines" className="mt-12">
          <h2 id="lines" className="text-2xl font-semibold tracking-[-0.02em]">Each workload</h2>
          <ol className="mt-4 space-y-5">
            {r.lines.map((line, i) => (
              <li key={line.line.id} className="reveal">
                <LineCard line={line} index={i} />
              </li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="share" className="mt-12">
          <h2 id="share" className="text-2xl font-semibold tracking-[-0.02em]">Share this report</h2>
          <p className="mt-1 text-sm text-muted">The public link shows models, volumes and savings. It never shows an email or company.</p>
          <div className="mt-4">
            <ShareRow url={url} text={shareText} />
          </div>
        </section>

        <details className="disclosure mt-12 card card-static p-5 sm:p-6">
          <summary className="cursor-pointer font-medium">Assumptions behind these numbers</summary>
          <ul className="mt-3 space-y-1 text-sm text-muted">
            <li>Prices: each provider&apos;s official list price, checked {report.priceChecked}.</li>
            <li>Cache hit rate on the repeated prefix: {pct(report.assumptions.cacheHitRate)}; prefixes under {count(report.assumptions.minCacheablePrefixTokens)} tokens get no caching.</li>
            <li>
              Easy requests that can be routed to a small model:{" "}
              {Object.entries(report.assumptions.routableShare)
                .map(([task, share]) => `${TASK_LABELS[task as keyof typeof TASK_LABELS]} ${pct(share)}`)
                .join(", ")}
              .
            </li>
            <li>Meterline committed capacity: {pct(report.assumptions.commitmentDiscount)} off what is left, shown separately.</li>
            <li>Levers are applied in order (model, routing, caching, batch), each on what the one before left, so nothing is counted twice.</li>
          </ul>
        </details>

        <p className="mt-10 text-sm">
          <Link href="/estimate" className="font-medium text-link underline">Run your own estimate</Link>
        </p>
    </>
  );
}

function headline(report: PublicReport): string {
  const r = report.result;
  if (r.band === "low") return "Your setup is already efficient.";
  const share = r.currentMonthly > 0 ? Math.round((r.monthlySaving / r.currentMonthly) * 100) : 0;
  return `You could cut your LLM bill by ${share}%, about ${usd(r.monthlySaving)} a month.`;
}

function Stat({
  label,
  value,
  note,
  accent,
  order,
}: {
  label: string;
  value: React.ReactNode;
  note: string;
  accent?: boolean;
  order: number;
}) {
  return (
    <div className="anim-up card p-5 sm:p-6" style={{ animationDelay: `${0.1 + order * 0.12}s` }}>
      <dt className="text-sm text-muted">{label}</dt>
      <dd className={`num mt-1 text-[clamp(28px,3.4vw,40px)] font-semibold tracking-[-0.02em] ${accent ? "glow-once text-save" : ""}`}>{value}</dd>
      <dd className="text-sm text-muted">{note}</dd>
    </div>
  );
}

function CallToAction({ report }: { report: PublicReport }) {
  const r = report.result;
  if (r.band === "high") {
    return (
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 id="cta" className="text-lg font-semibold">Meterline can take this further</h2>
          <p className="mt-1 text-sm text-muted">
            On top of the {usd(r.monthlySaving)} a month above, committed capacity would bring your bill to about{" "}
            {usd(r.withCommitmentMonthly)} a month.
          </p>
        </div>
        <SaveReport reportId={report.id} variant="call" />
      </div>
    );
  }
  if (r.band === "low") {
    return (
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 id="cta" className="text-lg font-semibold">Nothing big to fix right now</h2>
          <p className="mt-1 text-sm text-muted">
            The saving we found is under {usd(report.assumptions.lowSavingsThreshold)} a month, so we won&apos;t pretend otherwise.
          </p>
        </div>
        <SaveReport reportId={report.id} variant="alerts" />
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h2 id="cta" className="text-lg font-semibold">Keep this report</h2>
        <p className="mt-1 text-sm text-muted">Get the link by email so you can come back to it after you test the changes.</p>
      </div>
      <SaveReport reportId={report.id} variant="save" />
    </div>
  );
}

function LineCard({ line, index }: { line: LineResult; index: number }) {
  const l = line.line;
  const changed = line.recommended.id !== line.current.id;
  const saving = line.currentMonthly - line.optimisedMonthly;
  return (
    <article className="card card-static p-5 sm:p-6">
      <header className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
        <h3 className="font-semibold">
          {l.label ?? `Workload ${index + 1}`}: {TASK_LABELS[l.task]}
        </h3>
        <p className="num text-sm text-muted">
          {count(l.requestsPerMonth)} requests a month · {QUALITY_LABELS[l.quality]}
        </p>
      </header>
      <div className="mt-4 grid gap-4 sm:grid-cols-3">
        <div>
          <p className="text-xs text-muted">Today</p>
          <p className="font-medium">{line.current.name}</p>
          <p className="num text-sm">{usd(line.currentMonthly)} a month</p>
        </div>
        <div>
          <p className="text-xs text-muted">Recommended</p>
          <p className="font-medium">{changed ? line.recommended.name : `Stay on ${line.current.name}`}</p>
          <p className="num text-sm">{usd(line.optimisedMonthly)} a month</p>
        </div>
        <div>
          <p className="text-xs text-muted">Saving</p>
          <p className="num text-lg font-semibold text-save">{usd(saving)} a month</p>
        </div>
      </div>
      <p className="mt-3 text-sm">{line.reason}</p>

      <details className="disclosure mt-4 border-t border-line pt-4 text-sm">
        <summary className="cursor-pointer font-medium">Top options and what each lever did</summary>
        <table className="mt-3 w-full text-left">
          <caption className="sr-only">Top three model options</caption>
          <thead className="text-xs text-muted">
            <tr>
              <th className="py-1 font-medium">Model</th>
              <th className="py-1 font-medium">Monthly cost</th>
              <th className="py-1 font-medium">Tier</th>
              <th className="hidden py-1 font-medium sm:table-cell">Trade-off</th>
            </tr>
          </thead>
          <tbody>
            {line.topOptions.map((o) => (
              <tr key={o.model.id} className="border-t border-line align-top">
                <td className="py-2">{o.model.name}</td>
                <td className="num py-2">{usd(o.optimisedMonthly)}</td>
                <td className="py-2">{TIER_LABELS[o.tier]}</td>
                <td className="hidden py-2 text-muted sm:table-cell">{o.tradeOff}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <ul className="mt-4 space-y-1">
          {line.steps.map((s) => (
            <li key={s.lever} className="flex justify-between gap-4">
              <span>
                <span className="font-medium">{LEVER_LABELS[s.lever]}:</span> <span className="text-muted">{s.note}</span>
              </span>
              <span className="num shrink-0">{s.saving > 0 ? `−${usd(s.saving)}` : "—"}</span>
            </li>
          ))}
        </ul>
      </details>
    </article>
  );
}
