import Link from "next/link";
import { Icon, type IconName } from "@/components/icon";
import { QuickEstimate } from "@/components/quick-estimate";
import { SiteFooter, SiteHeader } from "@/components/site-header";

const HEADLINE = "Stop overpaying for your LLM API bill.";

const rows: { icon: IconName; title: string; body: string; href: string; visual: React.ReactNode }[] = [
  {
    icon: "Sparkles",
    title: "Describe it.",
    body: "A sentence or two is enough. You check every number before we calculate.",
    href: "/estimate?tab=words",
    visual: (
      <>
        <div className="rounded-2xl border border-line bg-surface-2 p-3.5 text-muted">About 40k support chats a month on GPT-6.3 Astra.</div>
        <div className="mt-3 flex flex-wrap gap-2">
          {["40,000 requests", "GPT-6.3 Astra", "Chat"].map((t, i) => (
            <span key={t} className="anim-up rounded-full bg-accent-soft px-2.5 py-1 text-[13px] text-link" style={{ animationDelay: `${0.2 + i * 0.12}s` }}>
              {t}
            </span>
          ))}
        </div>
      </>
    ),
  },
  {
    icon: "Upload",
    title: "Upload it.",
    body: "The CSV from your OpenAI or Anthropic console. Read once, never stored.",
    href: "/estimate?tab=upload",
    visual: (
      <div className="flex flex-col items-center gap-2 rounded-2xl border-2 border-dashed border-line p-7 text-center text-muted">
        <Icon name="Upload" size={28} strokeWidth={1.5} />
        usage-nov.csv · 412,300 requests
      </div>
    ),
  },
  {
    icon: "Plug",
    title: "Or connect it.",
    body: "A fresh report every week from your real usage, with a key you can delete.",
    href: "/connect",
    visual: (
      <>
        <p className="flex items-center gap-3 font-semibold">
          <span className="h-2.5 w-2.5 rounded-full bg-save" />
          OpenAI connected
        </p>
        <p className="mt-1.5 text-sm text-muted">Synced last night</p>
      </>
    ),
  },
];

const quotes = [
  "A small model now does our ticket tagging for a fiftieth of the price.",
  "The caching line alone paid for an afternoon of work.",
  "First cost tool that showed its maths.",
];

const faqs = [
  { q: "Is my data stored?", a: "Only the numbers you enter and the report, so it can have its own link. Email only if you ask us to send it, and never on the public link." },
  { q: "How accurate is this?", a: "Official list prices with the date we checked them, and plain maths you can read. Every assumption is listed on the report." },
  { q: "Which providers do you cover?", a: "OpenAI, Anthropic, Google Gemini, Mistral, DeepSeek and open-weight models on Groq." },
  { q: "Do I have to switch providers?", a: "No. Caching, batch pricing and smaller models from the same provider often save the most." },
  { q: "Who is behind Tallymind?", a: "Meterline, which sells discounted committed capacity for LLM APIs." },
];

const sample = [
  { label: "Today", value: "$3,040", w: 100, left: 0, tone: "bg-muted" },
  { label: "Model switch", value: "−$1,900", w: 62.5, left: 37.5, tone: "bg-accent" },
  { label: "Caching", value: "−$310", w: 10.2, left: 21.4, tone: "bg-accent" },
  { label: "Optimised", value: "$412", w: 13.6, left: 0, tone: "bg-save" },
];

export default function Home() {
  return (
    <>
      <SiteHeader />
      <main id="main" className="anim-up shell flex-1 pb-24 pt-10 sm:pt-16">
        <section className="grid items-center gap-10 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:gap-16">
          <div className="min-w-0">
            <p className="anim-up mb-5 inline-flex items-center gap-2 rounded-full border border-line bg-surface-2/70 px-3 py-1 text-[13px] text-muted backdrop-blur">
              <span className="h-1.5 w-1.5 rounded-full bg-save" />
              Free LLM cost check · 6 providers
            </p>
            <h1 className="text-[clamp(40px,5.2vw,84px)] font-semibold leading-[1.04] tracking-[-0.035em]">
              {HEADLINE.split(" ").map((w, i) => (
                <span key={i} className="word" style={{ animationDelay: `${0.05 + i * 0.06}s` }}>
                  {w}&nbsp;
                </span>
              ))}
            </h1>
            <p className="anim-up mt-6 max-w-xl text-[clamp(18px,1.7vw,22px)] leading-snug text-muted [animation-delay:.45s]">See your saving in seconds. Free, no sign-up.</p>
            <div className="anim-up mt-7 flex flex-wrap items-center gap-5 [animation-delay:.55s]">
              <Link href="/estimate" className="press inline-flex min-h-11 items-center rounded-full bg-accent px-6 text-[17px] font-medium text-white">
                Estimate my savings
              </Link>
              <Link href="/connect" className="inline-flex items-center gap-1 text-link">
                Connect usage <Icon name="ChevronRight" size={16} />
              </Link>
            </div>
          </div>
          <div className="relative isolate min-w-0">
            <div aria-hidden className="pointer-events-none absolute -inset-10 -z-10 rounded-[48px] bg-[radial-gradient(closest-side,var(--glow-1),transparent)] blur-2xl" />
            <QuickEstimate />
          </div>
        </section>
        <p className="reveal mt-12 text-center text-sm text-muted">Prices from OpenAI · Anthropic · Google · Mistral · DeepSeek · Groq</p>

        <section className="pt-24 text-center lg:pt-32">
          <p className="reveal eyebrow mb-4">Example report</p>
          <p className="reveal num text-gradient-save text-[clamp(56px,12vw,112px)] font-semibold leading-none tracking-[-0.04em]">$31,536</p>
          <p className="reveal mt-3 text-[22px] font-semibold tracking-[-0.015em]">a year, in our example report.</p>
          <figure aria-label="Example report" className="reveal card mx-auto mt-10 max-w-[880px] p-5 text-left sm:p-8">
            <figcaption className="text-[13px] text-muted">Example report · made-up numbers</figcaption>
            <div className="mt-4 grid gap-3">
              {sample.map((s, i) => (
                <div key={s.label} className="grid grid-cols-[88px_minmax(0,1fr)_64px] items-center gap-3 text-sm sm:grid-cols-[120px_minmax(0,1fr)_80px] sm:gap-4">
                  <span className="text-muted">{s.label}</span>
                  <div className="relative h-2.5 rounded-full bg-line/60">
                    <div
                      className={`bar-grow on-scroll absolute inset-y-0 rounded-full ${s.tone}`}
                      style={{ left: `${s.left}%`, width: `${s.w}%`, animationDelay: `${0.2 + i * 0.12}s`, ["--r0" as string]: `${8 + i * 5}%` }}
                    />
                  </div>
                  <span className="num text-right font-semibold">{s.value}</span>
                </div>
              ))}
            </div>
          </figure>
        </section>

        <p className="reveal eyebrow pt-24 text-center lg:pt-32">How it works</p>
        <h2 className="reveal mx-auto mt-3 max-w-2xl text-center text-[clamp(30px,3.6vw,44px)] font-semibold leading-tight tracking-[-0.025em]">
          Three ways in. Pick the one you have time for.
        </h2>
        {rows.map((r, i) => (
          <section key={r.title} className="reveal grid items-center gap-8 pt-16 md:grid-cols-2 md:gap-12 lg:gap-20 lg:pt-24">
            <div className={`min-w-0 ${i % 2 ? "md:order-2" : ""}`}>
              <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-accent-soft text-link ring-1 ring-inset ring-accent/20">
                <Icon name={r.icon} size={22} />
              </span>
              <h2 className="mt-4 text-[clamp(28px,3vw,38px)] font-semibold tracking-[-0.025em]">{r.title}</h2>
              <p className="mt-2 max-w-md text-[19px] text-muted">{r.body}</p>
              <Link href={r.href} className="mt-3 inline-flex items-center gap-1 text-link">
                Try it <Icon name="ChevronRight" size={16} />
              </Link>
            </div>
            <div className="card min-w-0 p-6 sm:p-8">{r.visual}</div>
          </section>
        ))}

        <section className="pt-24 lg:pt-32">
          <p className="reveal eyebrow mb-6 text-center">Early feedback</p>
          <ul className="grid gap-5 md:grid-cols-3">
            {quotes.map((q) => (
              <li key={q} className="reveal card p-6">
                <p className="text-lg leading-snug tracking-[-0.01em]">&ldquo;{q}&rdquo;</p>
                <p className="mt-3 text-xs text-muted">Sample quote, not a real customer yet</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="grid gap-8 pt-24 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:gap-16 lg:pt-32">
          <div className="lg:sticky lg:top-28 lg:self-start">
            <h2 className="reveal text-[clamp(34px,3.6vw,44px)] font-semibold tracking-[-0.022em]">Questions.</h2>
            <p className="reveal mt-2 max-w-xs text-muted">Short answers about your data, the maths and who runs Tallymind.</p>
          </div>
          <div className="min-w-0 border-t border-line">
            {faqs.map((f, i) => (
              <details key={f.q} open={i === 0} className="disclosure reveal border-b border-line py-5">
                <summary className="cursor-pointer text-[19px] font-semibold tracking-[-0.01em]">{f.q}</summary>
                <p className="mt-2 max-w-2xl pr-10 text-muted">{f.a}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="reveal pt-24 lg:pt-32">
          <div className="card card-static relative overflow-hidden px-6 py-14 text-center sm:py-20">
          <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(40rem_18rem_at_50%_0%,var(--glow-1),transparent_70%)]" />
          <p className="relative text-[clamp(34px,4.4vw,52px)] font-semibold tracking-[-0.025em]">See your number.</p>
          <p className="relative mt-2 text-muted">Takes about a minute. No sign-up.</p>
          <Link href="/estimate" className="press relative mt-7 inline-flex min-h-11 items-center rounded-full bg-accent px-6 text-[17px] font-medium text-white">
            Estimate my savings
          </Link>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
