import Link from "next/link";
import { Icon, type IconName } from "@/components/icon";
import { QuickEstimate } from "@/components/quick-estimate";
import { SiteFooter, SiteHeader } from "@/components/site-header";
import { CountOnView } from "@/components/count-on-view";
import { TypeDemo } from "@/components/type-demo";
import { MODELS, PROVIDER_NAMES } from "@/lib/pricing/catalog";
import { EmberGlow } from "@/components/ember-glow";
import { Splash } from "@/components/splash";
import { Roll } from "@/components/roll";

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

// A bill falling over twelve months for the example card, in % of its starting height.
const bars = [100, 98, 96, 92, 63, 61, 58, 50, 47, 33, 22, 14];

export default function Home() {
  return (
    <>
      <Splash />
      <SiteHeader />
      <main id="main" className="home-main anim-up shell flex-1 pb-24">
        <section aria-labelledby="hero-title" className="ember relative left-1/2 isolate -mt-24 w-screen -translate-x-1/2 overflow-hidden sm:-mt-28">
          <EmberGlow className="ember-glow" />
          <div className="relative z-10 mx-auto flex min-h-[min(100svh,920px)] max-w-[1100px] flex-col items-center px-6 pb-12 pt-40 text-center sm:pt-48">
            <h1 id="hero-title" aria-label={HEADLINE} className="text-[clamp(42px,6.4vw,92px)] font-normal leading-[1.06] tracking-[-0.03em] text-white">
              <span aria-hidden="true" className="ember-line block" style={{ animationDelay: "0.35s" }}>Stop overpaying</span>
              <span aria-hidden="true" className="ember-line block text-[#fb7a1e]" style={{ animationDelay: "0.51s" }}>for your LLM API bill</span>
            </h1>
            <p className="ember-rise mt-6 max-w-[520px] text-[clamp(16px,1.4vw,19px)] leading-relaxed text-white/75" style={{ animationDelay: "0.9s" }}>
              Tallymind reads what you spend on each model and shows the levers that cut it: smaller models, caching and batch pricing. Free, no sign-up.
            </p>
            <div className="ember-rise mt-10 flex flex-wrap items-center justify-center gap-6" style={{ animationDelay: "1.1s" }}>
              <Link href="/estimate" className="ember-cta group inline-flex min-h-12 items-center gap-2.5 border border-white/75 bg-zinc-50 pl-7 pr-6 text-base text-black">
                Estimate my savings
                <Icon name="ArrowRight" size={16} className="transition-transform duration-150 group-hover:translate-x-0.5" />
              </Link>
              <Link href="/connect" className="inline-flex items-center gap-1 text-white/75 transition-colors hover:text-white">
                Connect usage <Icon name="ChevronRight" size={16} />
              </Link>
            </div>
            <div className="mt-auto pt-20">
              <p className="ember-rise text-xs font-medium uppercase tracking-[0.09em] text-white/40" style={{ animationDelay: "1.1s" }}>
                {proof[0].value} models priced, checked {proof[2].value}
              </p>
              <ul className="mt-5 flex flex-wrap items-center justify-center gap-x-10 gap-y-3 text-white sm:gap-x-14">
                {Object.values(PROVIDER_NAMES).map((name, i) => (
                  <li key={name} className="ember-rise text-[17px] font-semibold opacity-70 transition-opacity hover:opacity-100" style={{ animationDelay: `${1.2 + i * 0.1}s` }}>
                    {name}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <section className="grid items-center gap-10 pt-20 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-16 lg:pt-28">
          <div className="reveal min-w-0">
            <p className="text-sm font-semibold text-[#c2410c] dark:text-[#fb923c]">Try it here</p>
            <h2 className="mt-3 text-[clamp(30px,3.6vw,44px)] font-semibold leading-tight tracking-[-0.025em]">Move the slider, watch the bill drop.</h2>
            <p className="mt-3 max-w-md text-[19px] text-muted">A support bot on a flagship model, priced with today&rsquo;s list prices. The full report covers every lever.</p>
            <dl className="mt-8 grid max-w-md grid-cols-3 divide-x divide-line border-t border-line pt-5">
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

        <section aria-labelledby="bento-title" className="pt-24 lg:pt-32">
          <h2 id="bento-title" className="reveal mx-auto max-w-2xl text-center text-[clamp(30px,3.6vw,44px)] font-semibold leading-tight tracking-[-0.025em]">
            Everything your bill hides, in one place.
          </h2>
          <div className="mt-12 grid gap-5 md:grid-cols-3">
            <article className="reveal bento card relative overflow-hidden p-6 sm:p-8 md:col-span-2">
              <p className="inline-flex rounded-full border border-line px-3 py-1 text-xs text-muted">Example report, made-up numbers</p>
              <div className="mt-6 flex flex-wrap items-end gap-x-4 gap-y-1">
                <p className="num text-[clamp(44px,6vw,72px)] font-semibold leading-none tracking-[-0.04em]">
                  <CountOnView value={412} duration={1200} />
                </p>
                <p className="pb-2 text-muted">
                  a month, down from <s className="num">$3,040</s>
                </p>
              </div>
              <div aria-hidden="true" className="bento-bars mt-8 flex h-24 items-end gap-1.5">
                {bars.map((h, i) => (
                  <span key={i} className="bento-bar flex-1 rounded-t-md" style={{ height: `${h}%`, animationDelay: `${0.1 + i * 0.05}s` }} />
                ))}
              </div>
              <h3 className="mt-6 text-[22px] font-semibold tracking-[-0.015em]">See where every dollar goes</h3>
              <p className="mt-1 max-w-lg text-muted">Each lever shows its own saving, so you can start with the biggest one.</p>
            </article>
            <article className="reveal bento card p-6 sm:p-8" style={{ ["--r0" as string]: "7%" }}>
              <p className="num text-[clamp(40px,4.4vw,56px)] font-semibold leading-none tracking-[-0.04em]">{proof[0].value}</p>
              <p className="mt-1 text-muted">models priced across {proof[1].value} providers</p>
              <ul className="mt-6 grid gap-2.5 text-sm">
                {Object.values(PROVIDER_NAMES).map((name) => (
                  <li key={name} className="flex items-center justify-between gap-3 border-b border-line pb-2.5 last:border-0">
                    <span>{name}</span>
                    <span className="flex items-center gap-1.5 text-muted">
                      <span className="h-2 w-2 rounded-full bg-save" />
                      {checkedOn}
                    </span>
                  </li>
                ))}
              </ul>
            </article>
            <article className="reveal bento card p-6 sm:p-8" style={{ ["--r0" as string]: "4%" }}>
              <div className="rounded-2xl border border-line bg-surface p-4">
                <p className="flex items-center gap-2 text-sm font-semibold">
                  <span className="bento-ping relative flex h-2.5 w-2.5 rounded-full bg-[#f97316]" />
                  Weekly report ready
                </p>
                <p className="mt-1 text-sm text-muted">Example: tagging job could move to a smaller model.</p>
              </div>
              <h3 className="mt-6 text-[22px] font-semibold tracking-[-0.015em]">Connect once, hear every week</h3>
              <p className="mt-1 text-muted">A fresh report from your real usage, with a key you can delete.</p>
            </article>
            <article className="reveal bento card p-6 sm:p-8 md:col-span-2" style={{ ["--r0" as string]: "10%" }}>
              <div aria-hidden="true" className="flex flex-wrap items-center gap-3 text-sm">
                <span className="rounded-full border border-line px-3 py-1.5">usage-nov.csv</span>
                <Icon name="ChevronRight" size={16} className="text-muted" />
                <span className="rounded-full border border-line px-3 py-1.5">read once</span>
                <Icon name="ChevronRight" size={16} className="text-muted" />
                <span className="rounded-full bg-save/15 px-3 py-1.5 text-save">numbers only</span>
              </div>
              <h3 className="mt-6 text-[22px] font-semibold tracking-[-0.015em]">Your files stay yours</h3>
              <p className="mt-1 max-w-lg text-muted">Upload the CSV from your OpenAI or Anthropic console. We read it once and keep only the numbers your report needs.</p>
            </article>
          </div>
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
          <div className="ember relative isolate overflow-hidden rounded-[28px] px-6 py-16 text-center sm:py-24">
            <EmberGlow id="ember-cta" className="ember-glow ember-glow-cta" />
            <p className="relative text-[clamp(34px,4.4vw,56px)] font-normal tracking-[-0.03em] text-white">
              See your <span className="text-[#fb7a1e]">number.</span>
            </p>
            <p className="relative mt-2 text-white/70">Takes about a minute. No sign-up.</p>
            <Link href="/estimate" className="ember-cta group relative mt-8 inline-flex min-h-12 items-center gap-2.5 border border-white/75 bg-zinc-50 pl-7 pr-6 text-base text-black">
              Estimate my savings
              <Icon name="ArrowRight" size={16} className="transition-transform duration-150 group-hover:translate-x-0.5" />
            </Link>
          </div>
        </section>
      </main>
      <SiteFooter next={{ href: "/estimate", label: "Estimate" }} />
    </>
  );
}
