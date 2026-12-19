import Link from "next/link";
import { Icon, type IconName } from "@/components/icon";
import { QuickEstimate } from "@/components/quick-estimate";
import { SiteFooter, SiteHeader } from "@/components/site-header";
import { CountOnView } from "@/components/count-on-view";
import { TypeDemo } from "@/components/type-demo";
import { MODELS, PROVIDER_NAMES } from "@/lib/pricing/catalog";
import { FlowLines } from "@/components/flow-lines";
import { Splash } from "@/components/splash";
import { Roll } from "@/components/roll";
import { BillStory } from "@/components/bill-story";
import { PriceRibbon } from "@/components/price-ribbon";
import { Magnetic } from "@/components/magnetic";

const HEADLINE = "Stop overpaying for your LLM API bill.";

const checkedOn = new Date(`${MODELS[0].checked}T00:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
const proof = [
  { value: String(MODELS.length), label: "models priced" },
  { value: String(Object.keys(PROVIDER_NAMES).length), label: "providers" },
  { value: checkedOn, label: "prices checked" },
];

const rows: { icon: IconName; title: string; body: string; href: string; visual: React.ReactNode }[] = [
  {
    icon: "Sparkles",
    title: "Describe it.",
    body: "A sentence or two is enough. You check every number before we calculate.",
    href: "/estimate?tab=words",
    visual: <TypeDemo text="About 40k support chats a month on GPT-6.3 Astra." chips={["40,000 requests", "GPT-6.3 Astra", "Chat"]} />,
  },
  {
    icon: "Upload",
    title: "Upload it.",
    body: "The CSV from your OpenAI or Anthropic console. Read once, never stored.",
    href: "/estimate?tab=upload",
    visual: (
      <div className="flex flex-col items-center gap-2 rounded-2xl border-2 border-dashed border-line p-7 text-center text-muted">
        <span className="drop-on-view inline-flex">
          <Icon name="Upload" size={28} strokeWidth={1.5} />
        </span>
        usage-nov.csv, 412,300 requests
        <div className="mt-2 h-1.5 w-full max-w-[220px] overflow-hidden rounded-full bg-line/60">
          <div className="bar-grow on-scroll h-full w-full rounded-full bg-accent" style={{ ["--r0" as string]: "18%" }} />
        </div>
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

const story = [
  { label: "Today", cut: 0, body: "A support bot and a nightly tagging job, all on one flagship model at list price." },
  { label: "Model switch", cut: 1900, body: "Move the tagging job to a smaller model that is rated well enough for it." },
  { label: "Prompt caching", cut: 310, body: "The long system prompt is the same every time, so cache it and pay a fraction for repeats." },
  { label: "Batch pricing", cut: 418, body: "Nightly work can wait a few hours, so send it through the batch API at half price." },
];


export default function Home() {
  return (
    <>
      <Splash />
      <Magnetic />
      <SiteHeader />
      <main id="main" className="home-main anim-up shell flex-1 pb-24 pt-10 sm:pt-16">
        <section className="relative isolate grid items-center gap-10 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:gap-16">
          <FlowLines className="hero-lines" />
          <div className="min-w-0">
            <h1 aria-label={HEADLINE} className="text-[clamp(44px,5.6vw,92px)] font-semibold leading-[1.02] tracking-[-0.04em]">
              {[
                <>
                  Stop <span className="strike">overpaying</span>
                </>,
                <>for your LLM</>,
                <>API bill.</>,
              ].map((line, i) => (
                <span key={i} aria-hidden="true" className="line-mask">
                  <span className="line-in" style={{ animationDelay: `${0.08 + i * 0.12}s` }}>
                    {line}
                  </span>
                </span>
              ))}
            </h1>
            <p className="anim-up mt-6 max-w-xl text-[clamp(18px,1.7vw,22px)] leading-snug text-muted [animation-delay:.45s]">See your saving in seconds. Free, no sign-up.</p>
            <div className="anim-up mt-7 flex flex-wrap items-center gap-5 [animation-delay:.55s]">
              <Link href="/estimate" className="magnetic press inline-flex min-h-12 items-center rounded-full bg-accent px-7 text-[17px] font-medium text-white">
                Estimate my savings
              </Link>
              <Link href="/connect" className="inline-flex items-center gap-1 text-link">
                Connect usage <Icon name="ChevronRight" size={16} />
              </Link>
            </div>
            <dl className="anim-up mt-10 grid max-w-md grid-cols-3 divide-x divide-line border-t border-line pt-5 [animation-delay:.65s]">
              {proof.map((p) => (
                <div key={p.label} className="flex flex-col px-4 first:pl-0">
                  <dt className="mt-1.5 text-[13px] leading-tight text-muted">{p.label}</dt>
                  <dd className="num order-first text-[clamp(22px,2.4vw,30px)] font-semibold leading-none tracking-[-0.02em]">{p.value}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div className="relative isolate min-w-0">
            <QuickEstimate />
          </div>
        </section>

        <PriceRibbon />

        <section aria-label="What one switch did to our example bill" className="statement relative left-1/2 mt-20 w-screen -translate-x-1/2 overflow-hidden py-24 sm:py-32">
          <FlowLines className="statement-lines" />
          <div className="shell relative">
            <p className="reveal max-w-xl text-[clamp(22px,2.4vw,30px)] font-semibold leading-snug tracking-[-0.02em]">
              Our example bill drops this much, using only levers you control.
            </p>
            <p className="fill-num num mt-4 font-semibold leading-[0.85] tracking-[-0.06em]">86%</p>
            <p className="reveal mt-6 max-w-md text-[17px] text-white/60">
              $3,040 a month down to $412, or <CountOnView value={31536} duration={1400} /> a year. Made-up numbers. Yours take about a minute.
            </p>
          </div>
        </section>

        <section className="pt-24 lg:pt-32">
          <h2 className="reveal mb-12 max-w-2xl text-[clamp(32px,3.8vw,52px)] font-semibold leading-tight tracking-[-0.03em]">
            Watch the bill shrink, one lever at a time.
          </h2>
          <BillStory start={3040} steps={story} />
        </section>

        <h2 className="reveal mx-auto max-w-2xl pt-24 lg:pt-32 text-center text-[clamp(30px,3.6vw,44px)] font-semibold leading-tight tracking-[-0.025em]">
          Three ways in. Pick the one you have time for.
        </h2>
        {rows.map((r, i) => (
          <section key={r.title} className="reveal grid items-center gap-8 pt-16 md:grid-cols-2 md:gap-12 lg:gap-20 lg:pt-24">
            <div className={`min-w-0 ${i % 2 ? "md:order-2" : ""}`}>
              <p aria-hidden="true" className="num flex items-center gap-3 text-[15px] font-semibold text-link">
                {String(i + 1).padStart(2, "0")}
                <span className="h-px w-10 bg-accent/40" />
                <Icon name={r.icon} size={18} className="text-muted" />
              </p>
              <h2 className="mt-4 text-[clamp(28px,3vw,38px)] font-semibold tracking-[-0.025em]">{r.title}</h2>
              <p className="mt-2 max-w-md text-[19px] text-muted">{r.body}</p>
              <Link href={r.href} className="mt-3 inline-flex items-center gap-1 text-link">
                <Roll>Try it</Roll> <Icon name="ChevronRight" size={16} />
              </Link>
            </div>
            <div className="card min-w-0 p-6 sm:p-8">{r.visual}</div>
          </section>
        ))}

        <section className="pt-24 lg:pt-32">
          <div>
            <ul className="grid gap-5 md:grid-cols-3">
              {quotes.map((q, i) => (
                <li key={q} className="reveal card p-6" style={{ ["--r0" as string]: `${i * 7}%` }}>
                  <p className="text-lg leading-snug tracking-[-0.01em]">&ldquo;{q}&rdquo;</p>
                  <p className="mt-3 text-xs text-muted">Sample quote, not a real customer yet</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="grid gap-8 pt-24 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:gap-16 lg:pt-32">
          <div className="lg:sticky lg:top-28 lg:self-start">
            <h2 className="reveal text-[clamp(34px,3.6vw,44px)] font-semibold tracking-[-0.022em]">
              Questions.<sup className="num ml-1.5 align-super text-[0.38em] font-medium text-muted">({faqs.length})</sup>
            </h2>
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
          <p className="relative text-[clamp(34px,4.4vw,52px)] font-semibold tracking-[-0.025em]">See your number.</p>
          <p className="relative mt-2 text-muted">Takes about a minute. No sign-up.</p>
          <Link href="/estimate" className="magnetic press relative mt-7 inline-flex min-h-11 items-center rounded-full bg-accent px-6 text-[17px] font-medium text-white">
            Estimate my savings
          </Link>
          </div>
        </section>
      </main>
      <SiteFooter next={{ href: "/estimate", label: "Estimate" }} />
    </>
  );
}
