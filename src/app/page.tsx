import Link from "next/link";
import { SiteFooter, SiteHeader } from "@/components/site-header";

const ways = [
  {
    href: "/estimate?tab=words",
    title: "Describe it in words",
    body: "Type how you use LLMs in a sentence or two. We turn it into numbers you can check.",
  },
  {
    href: "/estimate?tab=upload",
    title: "Upload a usage export",
    body: "Drop the CSV from your OpenAI or Anthropic console. The file is read, then thrown away.",
  },
  {
    href: "/connect",
    title: "Connect your account",
    body: "Get the same report every week from your real usage, with an encrypted key you can delete.",
  },
];

const steps = [
  { title: "Describe your workload", body: "Model, volume, prompt sizes and how good the answers must be." },
  { title: "See where the money goes", body: "Cheaper models that meet your bar, plus caching, batch and routing savings." },
  { title: "Share or save the report", body: "Every report gets its own link. Email is optional, and only after you see results." },
];

const faqs = [
  {
    q: "Is my data stored?",
    a: "Your workload numbers and the report are saved so the report can have its own link. Your email and company are saved only if you choose to email yourself the report, and they never appear on the public link. Uploaded files are read and thrown away. Connected keys are encrypted and can be deleted in one click. The proxy logs token counts and costs, never prompts or responses.",
  },
  {
    q: "How accurate is this?",
    a: "Prices come from each provider's official pricing page, with the date we checked them. The maths is plain code, not an AI guess, and every assumption is listed on the report. Treat it as a well-reasoned estimate, then test the recommended model on your own prompts before you switch.",
  },
  {
    q: "Which providers do you cover?",
    a: "OpenAI, Anthropic, Google Gemini, Mistral, DeepSeek and open-weight models on Groq, with each provider's flagship, mid-size and smallest model.",
  },
  {
    q: "Do I have to switch providers to save money?",
    a: "No. Many savings come from prompt caching, batch pricing or sending easy requests to a smaller model from the same provider. Each recommendation says what the change costs you in effort.",
  },
  {
    q: "Who is behind Tallymind?",
    a: "Tallymind is a free tool from Meterline, which sells discounted committed capacity for LLM APIs. If your saving is large we'll offer a call; if not, we'll tell you you're already efficient.",
  },
];

const mockQuotes = [
  "We were sending ticket tagging to a frontier model. A small model does it for a fiftieth of the price.",
  "The caching line alone paid for an afternoon of work.",
  "First cost tool that showed its maths instead of a magic number.",
];

function SampleReport() {
  const rows = [
    { label: "Today", value: "$3,040", note: "per month" },
    { label: "Optimised", value: "$412", note: "per month" },
    { label: "You'd save", value: "$31,536", note: "per year" },
  ];
  return (
    <figure className="rounded-2xl border border-line bg-white p-5 shadow-sm" aria-label="Example report">
      <figcaption className="mb-4 flex items-center justify-between text-xs uppercase tracking-wide text-muted">
        <span>Example report</span>
        <span className="rounded-full bg-accent-soft px-2 py-0.5 text-accent">made-up numbers</span>
      </figcaption>
      <dl className="grid grid-cols-3 gap-3">
        {rows.map((r, i) => (
          <div key={r.label}>
            <dt className="text-xs text-muted">{r.label}</dt>
            <dd className={`num mt-1 text-2xl font-semibold ${i === 2 ? "text-accent" : ""}`}>{r.value}</dd>
            <dd className="text-xs text-muted">{r.note}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-4 border-t border-line pt-3 text-sm text-muted">
        Biggest change: move nightly ticket tagging from a flagship model to a small one, and batch it.
      </p>
    </figure>
  );
}

export default function Home() {
  return (
    <>
      <SiteHeader />
      <main id="main" className="mx-auto w-full max-w-5xl flex-1 px-5">
        <section className="grid items-center gap-10 py-16 md:grid-cols-2 md:py-24">
          <div>
            <h1 className="text-4xl font-semibold leading-tight tracking-tight md:text-5xl">
              Stop overpaying for your LLM API bill.
            </h1>
            <p className="mt-5 text-lg leading-relaxed text-muted">
              Describe your workload and see, in two minutes, which cheaper models fit your quality bar and which
              pricing levers you&apos;re missing.
            </p>
            <div className="mt-8 flex flex-col items-start gap-3">
              <Link
                href="/estimate"
                className="rounded-lg bg-accent px-5 py-3 font-medium text-white hover:opacity-90"
              >
                Estimate my savings
              </Link>
              <p className="text-sm text-muted">Free. No sign-up. Your numbers stay yours.</p>
            </div>
          </div>
          <SampleReport />
        </section>

        <section aria-labelledby="ways" className="py-10">
          <h2 id="ways" className="text-xl font-semibold">Other ways in</h2>
          <ul className="mt-5 grid gap-4 md:grid-cols-3">
            {ways.map((w) => (
              <li key={w.href}>
                <Link
                  href={w.href}
                  className="block h-full rounded-xl border border-line p-5 hover:border-accent"
                >
                  <span className="font-medium">{w.title}</span>
                  <span className="mt-2 block text-sm text-muted">{w.body}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="how" className="py-10">
          <h2 id="how" className="text-xl font-semibold">How it works</h2>
          <ol className="mt-5 grid gap-6 md:grid-cols-3">
            {steps.map((s, i) => (
              <li key={s.title} className="flex gap-4">
                <span className="num flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent-soft font-semibold text-accent">
                  {i + 1}
                </span>
                <span>
                  <span className="font-medium">{s.title}</span>
                  <span className="mt-1 block text-sm text-muted">{s.body}</span>
                </span>
              </li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="proof" className="py-10">
          <h2 id="proof" className="text-xl font-semibold">What teams say</h2>
          <p className="mt-1 text-sm text-warn">Example quotes for layout only, not real customers yet.</p>
          <ul className="mt-5 grid gap-4 md:grid-cols-3">
            {mockQuotes.map((q) => (
              <li key={q} className="rounded-xl bg-slate-50 p-5 text-sm leading-relaxed">
                &ldquo;{q}&rdquo;
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="faq" className="py-10 pb-20">
          <h2 id="faq" className="text-xl font-semibold">Questions</h2>
          <div className="mt-5 divide-y divide-line border-y border-line">
            {faqs.map((f) => (
              <details key={f.q} className="group py-4">
                <summary className="cursor-pointer list-none font-medium marker:hidden">
                  <span className="flex items-center justify-between">
                    {f.q}
                    <span aria-hidden className="text-muted transition group-open:rotate-45">+</span>
                  </span>
                </summary>
                <p className="mt-3 text-sm leading-relaxed text-muted">{f.a}</p>
              </details>
            ))}
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
