import Link from "next/link";
import { CountUp } from "@/components/count-up";
import { Icon } from "@/components/icon";
import { QuickEstimate } from "@/components/quick-estimate";
import { SiteFooter, SiteHeader } from "@/components/site-header";
import { analyseWorkload } from "@/lib/engine/calculate";
import type { WorkloadLine } from "@/lib/engine/types";
import { MODELS } from "@/lib/pricing/catalog";
import { usd } from "@/lib/ui/format";
import { MODEL_COUNT, PROVIDER_COUNT, perM } from "@/lib/ui/prices-meta";

/** The example on this page is a real run of the engine, so every figure matches what the tool would say. */
const EXAMPLE: { name: string; volume: string; line: WorkloadLine }[] = [
  {
    name: "Support chat",
    volume: "40,000 a month",
    line: { id: "a", modelId: "gpt-6.3-astra", requestsPerMonth: 40_000, avgInputTokens: 3000, avgOutputTokens: 400, task: "chat", quality: "good-enough", cachedPrefixShare: 0.6, deferrableShare: 0 },
  },
  {
    name: "Ticket tagging",
    volume: "120,000 a month",
    line: { id: "b", modelId: "claude-opus-5-5", requestsPerMonth: 120_000, avgInputTokens: 1200, avgOutputTokens: 60, task: "classification", quality: "cheapest", cachedPrefixShare: 0.5, deferrableShare: 0.8 },
  },
  {
    name: "Code review",
    volume: "15,000 a month",
    line: { id: "c", modelId: "claude-sonnet-5-5", requestsPerMonth: 15_000, avgInputTokens: 6000, avgOutputTokens: 900, task: "code", quality: "frontier", cachedPrefixShare: 0.7, deferrableShare: 0 },
  },
];

const HEADLINE = ["Your", "LLM", "bill,", "\n", "minus", "the", "waste."];

const ways = [
  { n: "01", title: "Describe it", body: "A sentence is enough. You check every number before we price it.", sample: "40,000 requests · GPT-6.3 Astra · Chat", href: "/estimate?tab=words" },
  { n: "02", title: "Upload it", body: "The CSV from your OpenAI or Anthropic console. Read once, never stored.", sample: "usage-nov.csv · 412,300 rows", href: "/estimate?tab=upload" },
  { n: "03", title: "Connect it", body: "A read-only usage key gives you a fresh report every week.", sample: "OpenAI · synced last night", href: "/connect" },
];

const faqs = [
  { q: "Is my data stored?", a: "Only the numbers you enter and the report, so it can have its own link. Email only if you ask for it, and never on the public link." },
  { q: "How accurate is this?", a: "Official list prices with the date we checked them, and plain maths you can read. Every assumption is on the report." },
  { q: "Which providers do you cover?", a: "OpenAI, Anthropic, Google, Mistral, DeepSeek and open-weight models on Groq." },
  { q: "Do I have to switch providers?", a: "No. Caching, batch pricing and smaller models from the same provider often save the most." },
  { q: "Who is behind Tallymind?", a: "Meterline, which sells discounted committed capacity for LLM APIs." },
];

export default function Home() {
  const report = analyseWorkload(EXAMPLE.map((e) => e.line));
  const rows = EXAMPLE.map((e, i) => ({ ...e, r: report.lines[i] }));
  const max = Math.max(...rows.map((x) => x.r.currentMonthly));
  const ticker = [...MODELS].sort((a, b) => b.inputPerM - a.inputPerM);

  return (
    <>
      <SiteHeader />
      <main id="main" className="flex-1">
        <section className="mx-auto flex max-w-[1200px] flex-wrap items-center gap-14 px-5 pt-16 sm:px-8 sm:pt-20">
          <div className="min-w-0 flex-[1_1_440px]">
            <h1 className="text-[clamp(44px,7vw,68px)] leading-none tracking-[-0.03em]">
              {HEADLINE.map((w, i) =>
                w === "\n" ? (
                  <br key={i} />
                ) : (
                  <span key={i} className="word" style={{ animationDelay: `${0.05 + i * 0.06}s` }}>
                    {w}&nbsp;
                  </span>
                ),
              )}
            </h1>
            <p className="anim-up mt-6 max-w-[470px] text-xl leading-snug text-muted [animation-delay:.45s]">
              Tell us what you run. We price it against every major model and show what to change.
            </p>
            <form action="/estimate" className="anim-up mt-8 flex max-w-[520px] flex-wrap gap-2 [animation-delay:.55s]">
              <input type="hidden" name="tab" value="words" />
              <label htmlFor="describe" className="sr-only">
                Describe your workload
              </label>
              <input
                id="describe"
                name="q"
                placeholder="40k support chats a month on GPT-6.3 Astra"
                className="h-11 min-w-0 flex-[1_1_260px] rounded-[10px] border border-line bg-surface px-4 placeholder:text-muted"
              />
              <button type="submit" className="press h-11 rounded-md bg-accent px-5 font-medium text-accent-ink">
                Estimate
              </button>
            </form>
            <p className="anim-up mt-3 text-[13px] text-muted [animation-delay:.6s]">
              Free. No sign-up. Or{" "}
              <Link href="/estimate?tab=upload" className="ul text-foreground">
                upload a usage export
              </Link>
              .
            </p>
          </div>

          <figure aria-label="Example report" className="card anim-zoom min-w-0 flex-[1_1_440px] overflow-hidden [animation-delay:.3s]">
            <div className="flex h-9 items-center gap-1.5 border-b border-line bg-wash px-3.5" aria-hidden="true">
              <span className="h-2.5 w-2.5 rounded-full bg-line" />
              <span className="h-2.5 w-2.5 rounded-full bg-line" />
              <span className="h-2.5 w-2.5 rounded-full bg-line" />
              <span className="ml-3 font-mono text-[11px] text-muted">tallymind.vercel.app/r/example</span>
            </div>
            <div className="p-6">
              <p className="lab">Example report</p>
              <p className="mt-2.5 text-[44px] leading-none tracking-[-0.03em]">
                <span className="hl">
                  <CountUp value={report.annualSaving} />
                </span>
              </p>
              <p className="mt-1.5 text-muted">a year, from three workloads</p>
              <ul className="mt-5">
                {rows.map((x, i) => (
                  <li key={x.name} className="border-t border-line py-3">
                    <div className="flex justify-between gap-3">
                      <p>{x.name}</p>
                      <p className="num">
                        {usd(x.r.currentMonthly)} <span className="text-muted">→</span> {usd(x.r.optimisedMonthly)}
                      </p>
                    </div>
                    <p className="text-[13px] text-muted">
                      {x.r.current.name} → {x.r.recommended.name}
                    </p>
                    <div className="relative mt-2 h-1.5 rounded-full bg-wash" aria-hidden="true">
                      <div
                        className="bar-grow absolute inset-y-0 left-0 rounded-full bg-muted/40"
                        style={{ width: `${(x.r.currentMonthly / max) * 100}%`, animationDelay: `${0.6 + i * 0.12}s` }}
                      />
                      <div
                        className="bar-grow absolute inset-y-0 left-0 rounded-full bg-foreground"
                        style={{ width: `${Math.max(1, (x.r.optimisedMonthly / max) * 100)}%`, animationDelay: `${0.9 + i * 0.12}s` }}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </figure>
        </section>

        <div className="mt-20 flex h-12 items-center overflow-hidden bg-inv text-[13px] text-inv-fg" aria-label="List prices per million tokens">
          <span className="lab shrink-0 pl-5 pr-5 text-accent! sm:pl-8">Per 1M tokens</span>
          <div className="min-w-0 flex-1 overflow-hidden">
            <div className="ticker">
              {[0, 1].map((copy) => (
                <ul key={copy} className="flex" aria-hidden={copy === 1}>
                  {ticker.map((m) => (
                    <li key={m.id} className="num flex gap-2.5 border-r border-white/10 px-7 whitespace-nowrap">
                      <span className="text-inv-muted">{m.name}</span>
                      <span>{perM(m.inputPerM)} in</span>
                      <span>{perM(m.outputPerM)} out</span>
                    </li>
                  ))}
                </ul>
              ))}
            </div>
          </div>
        </div>

        <section className="reveal mx-auto mt-24 max-w-[1200px] px-5 sm:px-8">
          <p className="lab">Three ways in</p>
          <div className="mt-4 grid border-t border-line md:grid-cols-3">
            {ways.map((w, i) => (
              <Link
                key={w.n}
                href={w.href}
                className={`group block py-7 md:px-7 ${i === 0 ? "md:pl-0" : "border-t border-line md:border-t-0 md:border-l"}`}
              >
                <p className="lab font-mono">{w.n}</p>
                <h2 className="mt-3.5 flex items-center gap-1.5 text-2xl tracking-[-0.01em]">
                  {w.title}
                  <Icon name="ArrowRight" size={18} className="transition-transform group-hover:translate-x-1" />
                </h2>
                <p className="mt-1.5 text-muted">{w.body}</p>
                <p className="mt-5 rounded-xl bg-wash p-3.5 text-sm">{w.sample}</p>
              </Link>
            ))}
          </div>
        </section>

        <section className="reveal mx-auto mt-24 max-w-[1200px] px-5 sm:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 className="max-w-[560px] text-[40px] leading-[1.05] tracking-[-0.02em]">Every line, priced at today&apos;s list rates.</h2>
            <Link href="/estimate" className="press inline-flex h-11 items-center rounded-md border border-foreground px-4 hover:bg-wash">
              Price your own
            </Link>
          </div>
          <table className="num mt-7 w-full text-left">
            <thead>
              <tr className="lab">
                <th className="py-3 font-normal">Workload</th>
                <th className="hidden py-3 font-normal md:table-cell">Today</th>
                <th className="py-3 font-normal">Switch to</th>
                <th className="hidden py-3 font-normal md:table-cell">Was</th>
                <th className="py-3 text-right font-normal">Now</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((x) => (
                <tr key={x.name} className="border-t border-line align-top">
                  <td className="py-4">
                    {x.name}
                    <br />
                    <span className="text-[13px] text-muted">{x.volume}</span>
                  </td>
                  <td className="hidden py-4 text-muted md:table-cell">{x.r.current.name}</td>
                  <td className="py-4">{x.r.recommended.name}</td>
                  <td className="hidden py-4 text-muted md:table-cell">{usd(x.r.currentMonthly)}</td>
                  <td className="py-4 text-right">
                    {usd(x.r.optimisedMonthly)}
                    <span className="text-muted">/mo</span>
                  </td>
                </tr>
              ))}
              <tr className="border-t border-foreground">
                <td className="py-4">Total</td>
                <td className="hidden md:table-cell" />
                <td />
                <td className="hidden py-4 md:table-cell">{usd(report.currentMonthly)}</td>
                <td className="py-4 text-right">
                  <span className="hl">{usd(report.optimisedMonthly)}</span>
                  <span className="text-muted">/mo</span>
                </td>
              </tr>
            </tbody>
          </table>
        </section>

        <section className="reveal mx-auto mt-24 max-w-[1200px] px-5 sm:px-8">
          <QuickEstimate />
        </section>

        <section className="reveal mx-auto mt-24 flex max-w-[1200px] flex-wrap gap-10 px-5 sm:px-8">
          <h2 className="flex-[1_1_260px] text-[40px] tracking-[-0.02em]">Questions</h2>
          <div className="min-w-0 flex-[2_1_480px] border-b border-line">
            {faqs.map((f, i) => (
              <details key={f.q} open={i === 0} className="group border-t border-line py-5">
                <summary className="flex cursor-pointer list-none justify-between gap-4 text-lg [&::-webkit-details-marker]:hidden">
                  {f.q}
                  <span className="text-2xl leading-none text-muted transition-transform duration-300 group-open:rotate-45" aria-hidden="true">
                    +
                  </span>
                </summary>
                <p className="mt-2.5 max-w-[640px] text-muted">{f.a}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="reveal mx-auto mt-24 max-w-[1200px] px-5 sm:px-8">
          <div className="flex flex-wrap items-end justify-between gap-6 rounded-2xl bg-inv px-8 py-14 text-inv-fg sm:px-10">
            <div>
              <h2 className="text-[clamp(36px,5vw,56px)] leading-none tracking-[-0.03em]">See your number.</h2>
              <p className="mt-3 text-inv-muted">
                {MODEL_COUNT} models from {PROVIDER_COUNT} providers. Free, no account.
              </p>
            </div>
            <Link href="/estimate" className="press inline-flex h-11 items-center rounded-md bg-accent px-5 font-medium text-accent-ink">
              Estimate my savings
            </Link>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
