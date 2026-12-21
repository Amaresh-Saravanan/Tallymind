"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useId, useMemo, useState } from "react";
import { monthlyCost } from "@/lib/engine/calculate";
import { QUALITY_REQUIREMENTS, TASK_TYPES, type CustomModel, type WorkloadLine } from "@/lib/engine/types";
import { MODELS, PROVIDER_NAMES, getModel, modelForLine } from "@/lib/pricing/catalog";
import { LINE_LIMITS, checkedLineSchema } from "@/lib/engine/schema";
import { QUALITY_LABELS, TASK_LABELS, count, pct, usd } from "@/lib/ui/format";

type Tab = "form" | "words" | "upload";
type FormLine = WorkloadLine & { inferred?: string[] };

const STORAGE_KEY = "tallymind:estimate:v1";
const INTAKE_MAX_CHARS = 2000;
const MAX_CSV_BYTES = 5 * 1024 * 1024;

const EXAMPLES = [
  "We run a support bot on GPT-6.3 Astra, about 40k chats a month with a long system prompt, and a nightly job that tags 200k tickets.",
  "Our coding assistant uses Claude Opus 5.5 for around 15,000 requests a month, with big repository context on every call.",
];

function newId(): string {
  return Math.random().toString(36).slice(2, 10);
}

function blankLine(): FormLine {
  return {
    id: newId(),
    modelId: "gpt-6.2-sol",
    requestsPerMonth: 10_000,
    avgInputTokens: 1_500,
    avgOutputTokens: 300,
    task: "chat",
    quality: "good-enough",
    cachedPrefixShare: 0.5,
    deferrableShare: 0,
  };
}

function stripInferred(line: FormLine): WorkloadLine {
  const copy: FormLine = { ...line };
  delete copy.inferred;
  return copy;
}

/** The same schema the API uses, so a line the form accepts is never refused by the server. */
function isValid(l: FormLine): boolean {
  return checkedLineSchema.safeParse(stripInferred(l)).success;
}

/** True when a number field is empty, zero or above what the API accepts. */
const outOfRange = (n: number, max: number) => !(n >= 1 && n <= max);

function errorMessage(body: unknown, fallback: string): string {
  const msg = (body as { error?: { message?: string } } | null)?.error?.message;
  return typeof msg === "string" ? msg : fallback;
}

export function EstimateClient() {
  const router = useRouter();
  const params = useSearchParams();
  const initialTab = (["form", "words", "upload"] as const).find((t) => t === params.get("tab")) ?? "form";

  const [tab, setTab] = useState<Tab>(initialTab);
  const [slide, setSlide] = useState<"" | "tab-in-right" | "tab-in-left">("");
  const [removing, setRemoving] = useState<string[]>([]);
  // This component only renders in the browser (see estimate-loader), so it can read the saved form directly.
  const [saved] = useState<FormLine[] | null>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? (JSON.parse(raw) as FormLine[]) : null;
      return Array.isArray(parsed) && parsed.length > 0 ? parsed : null;
    } catch {
      return null; // A broken saved entry is ignored; the visitor starts fresh.
    }
  });
  const [lines, setLines] = useState<FormLine[]>(() => saved ?? [blankLine()]);
  const [restored, setRestored] = useState(saved !== null);
  const [notice, setNotice] = useState<{ tone: "info" | "warn"; text: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  // After "See my savings" the app moves to the report but keeps this page alive in the
  // background (and the browser may keep it in its back/forward cache). Coming back would
  // otherwise show the button stuck on "Working it out…", so reset it whenever the page is
  // hidden or restored.
  useEffect(() => {
    const onPageShow = (e: PageTransitionEvent) => {
      if (e.persisted) setSubmitting(false);
    };
    window.addEventListener("pageshow", onPageShow);
    return () => {
      window.removeEventListener("pageshow", onPageShow);
      setSubmitting(false);
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
    } catch {
      // Private mode or a full quota: the form still works, it just won't survive a reload.
    }
  }, [lines]);

  const currentTotal = useMemo(
    () =>
      lines.filter(isValid).reduce((t, l) => {
        try {
          return t + monthlyCost(modelForLine(l), l, 1, { caching: false, deferral: false });
        } catch {
          return t;
        }
      }, 0),
    [lines],
  );
  const allValid = lines.length > 0 && lines.every(isValid);

  function update(id: string, patch: Partial<FormLine>) {
    setLines((ls) =>
      ls.map((l) =>
        l.id === id
          ? { ...l, ...patch, inferred: l.inferred?.filter((f) => !(f in patch)) }
          : l,
      ),
    );
  }

  function goTab(next: Tab) {
    if (next === tab) return;
    const order: Tab[] = ["form", "words", "upload"];
    setSlide(order.indexOf(next) > order.indexOf(tab) ? "tab-in-right" : "tab-in-left");
    setTab(next);
  }

  function removeLine(id: string) {
    const instant = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setRemoving((r) => [...r, id]);
    window.setTimeout(
      () => {
        setLines((ls) => ls.filter((l) => l.id !== id));
        setRemoving((r) => r.filter((x) => x !== id));
      },
      instant ? 0 : 260,
    );
  }

  function applyLines(next: FormLine[], message: string, tone: "info" | "warn" = "info") {
    setLines(next.length ? next : [blankLine()]);
    setRestored(false);
    setNotice({ tone, text: message });
    goTab("form");
  }

  async function submit() {
    setSubmitting(true);
    setSubmitError(null);
    try {
      const res = await fetch("/api/reports", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ lines: lines.map(stripInferred) }),
      });
      const body = await res.json().catch(() => null);
      if (!res.ok) throw new Error(errorMessage(body, "Something went wrong. Please try again."));
      router.push((body as { url: string }).url);
    } catch (e) {
      setSubmitError(e instanceof Error ? e.message : "Something went wrong. Please try again.");
      setSubmitting(false);
    }
  }

  return (
    <div className="mt-8">
      <div
        role="tablist"
        aria-label="Ways to describe your workload"
        className="relative grid max-w-md grid-cols-3 rounded-full bg-surface p-1 text-sm"
      >
        <span
          aria-hidden
          className="absolute inset-y-1 left-1 w-[calc((100%-0.5rem)/3)] rounded-full bg-surface-2 shadow-sm transition-transform duration-300 [transition-timing-function:var(--ease)] motion-reduce:transition-none"
          style={{ transform: `translateX(${["form", "words", "upload"].indexOf(tab) * 100}%)` }}
        />
        {(
          [
            ["form", "Form"],
            ["words", "In words"],
            ["upload", "Upload"],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            role="tab"
            type="button"
            aria-selected={tab === key}
            onClick={() => goTab(key)}
            className={`press relative z-10 min-h-10 rounded-full px-3 font-medium transition-colors ${
              tab === key ? "text-foreground" : "text-muted hover:text-foreground"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {notice && (
        <p
          role="status"
          className={`mt-6 rounded-lg px-4 py-3 text-sm ${notice.tone === "warn" ? "bg-warn-soft text-warn" : "bg-accent-soft text-link"}`}
        >
          {notice.text}
        </p>
      )}

      {tab === "form" && (
        <section aria-label="Workload form" className={`mt-6 ${slide}`}>
          {restored && (
            <p className="mb-4 flex items-center gap-3 text-sm text-muted">
              Restored your last entry.
              <button
                type="button"
                className="underline hover:text-foreground"
                onClick={() => {
                  setLines([blankLine()]);
                  setRestored(false);
                }}
              >
                Clear
              </button>
            </p>
          )}
          <ol className="space-y-5">
            {lines.map((line, i) => (
              <li key={line.id} className={removing.includes(line.id) ? "shrink-out" : "grow-in"}>
                <LineCard
                  index={i}
                  line={line}
                  canRemove={lines.length > 1}
                  onChange={(patch) => update(line.id, patch)}
                  onRemove={() => removeLine(line.id)}
                />
              </li>
            ))}
          </ol>
          <button
            type="button"
            onClick={() => setLines((ls) => [...ls, blankLine()])}
            className="mt-4 min-h-11 rounded-full border border-line bg-surface-2 press px-5 text-sm font-medium hover:border-accent"
          >
            Add another workload
          </button>

          <div className="frost bar-solid sticky bottom-3 z-10 mt-8 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded-2xl border py-2.5 pl-4 pr-2.5 sm:bottom-5 sm:py-3 sm:pl-6 sm:pr-3">
            <p className="text-sm text-muted">
              <span className="hidden sm:inline">Current spend at list price: </span>
              <span className="sm:hidden">Today: </span>
              <span className="num text-base font-semibold text-foreground">{usd(currentTotal)}</span> a month
            </p>
            <div className="contents sm:flex sm:flex-col sm:items-end sm:gap-1">
              <button
                type="button"
                disabled={!allValid || submitting}
                onClick={submit}
                className={`min-h-11 rounded-full bg-accent press px-5 font-medium text-white hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50 ${submitting ? "is-working" : ""}`}
              >
                {submitting ? "Working it out…" : "See my savings"}
              </button>
              {!allValid && <span className="basis-full text-xs text-warn sm:basis-auto">Fix the highlighted fields first.</span>}
              {submitError && (
                <span role="alert" className="basis-full text-xs text-warn sm:basis-auto">
                  {submitError}
                </span>
              )}
            </div>
          </div>
        </section>
      )}

      {tab === "words" && (
        <div className={slide}>
          <WordsTab onLines={applyLines} initialText={params.get("q") ?? ""} />
        </div>
      )}
      {tab === "upload" && (
        <div className={slide}>
          <UploadTab onLines={applyLines} />
        </div>
      )}
    </div>
  );
}

function Field({
  label,
  help,
  className,
  children,
}: {
  label: string;
  help?: string;
  className?: string;
  children: (id: string) => React.ReactNode;
}) {
  const id = useId();
  return (
    <div className={className}>
      <label htmlFor={id} className="block text-sm font-medium">
        {label}
      </label>
      <div className="mt-1">{children(id)}</div>
      {help && <p className="mt-1 text-xs text-muted">{help}</p>}
    </div>
  );
}

const inputClass =
  "pick num min-h-11 w-full rounded-xl border border-line bg-surface-2 px-3 text-sm transition-colors focus:border-accent aria-[invalid=true]:border-warn";

function InferredTag({ show }: { show: boolean }) {
  if (!show) return null;
  return (
    <span className="ml-2 rounded bg-warn-soft px-1.5 py-0.5 text-[11px] font-medium text-warn" title="Inferred from your description">
      Inferred
    </span>
  );
}

function CustomModelFields({
  value,
  onChange,
}: {
  value: CustomModel;
  onChange: (next: CustomModel) => void;
}) {
  const price = (v: string) => {
    const n = Number(v);
    return Number.isFinite(n) && n >= 0 ? n : 0;
  };
  return (
    <div className="grow-in grid gap-x-5 gap-y-4 rounded-2xl border border-dashed border-line p-4 sm:col-span-2 sm:grid-cols-2 lg:col-span-4 lg:grid-cols-4">
      <Field label="Model name">
        {(id) => (
          <input
            id={id}
            type="text"
            maxLength={60}
            placeholder="e.g. Llama 4 on our own GPUs"
            className={inputClass}
            aria-invalid={!value.name.trim()}
            value={value.name}
            onChange={(e) => onChange({ ...value, name: e.target.value })}
          />
        )}
      </Field>
      <Field label="Runs on">
        {(id) => (
          <select
            id={id}
            className={inputClass}
            value={value.provider}
            onChange={(e) => onChange({ ...value, provider: e.target.value as CustomModel["provider"] })}
          >
            {Object.entries(PROVIDER_NAMES).map(([p, name]) => (
              <option key={p} value={p}>
                {name}
              </option>
            ))}
            <option value="other">Self-hosted or other</option>
          </select>
        )}
      </Field>
      <Field label="Input price, $ per 1M tokens">
        {(id) => (
          <input
            id={id}
            type="number"
            inputMode="decimal"
            min={0}
            step="0.01"
            className={inputClass}
            value={value.inputPerM}
            onChange={(e) => onChange({ ...value, inputPerM: price(e.target.value) })}
          />
        )}
      </Field>
      <Field label="Output price, $ per 1M tokens">
        {(id) => (
          <input
            id={id}
            type="number"
            inputMode="decimal"
            min={0}
            step="0.01"
            className={inputClass}
            value={value.outputPerM}
            onChange={(e) => onChange({ ...value, outputPerM: price(e.target.value) })}
          />
        )}
      </Field>
      <p className="text-sm text-muted sm:col-span-2 lg:col-span-4">
        Priced as you enter it. We can&apos;t rate a model we don&apos;t know, so we compare it with listed models but never suggest switching to it.
      </p>
    </div>
  );
}

function LineCard({
  index,
  line,
  canRemove,
  onChange,
  onRemove,
}: {
  index: number;
  line: FormLine;
  canRemove: boolean;
  onChange: (patch: Partial<FormLine>) => void;
  onRemove: () => void;
}) {
  const inferred = (f: string) => line.inferred?.includes(f) ?? false;
  const num = (v: string) => (v === "" ? 0 : Math.max(0, Math.round(Number(v))));
  const byProvider = Object.entries(PROVIDER_NAMES).map(([provider, name]) => ({
    name,
    models: MODELS.filter((m) => m.provider === provider),
  }));

  return (
    <fieldset className="card card-static p-5 sm:p-6">
      <legend className="float-left mb-4 w-full text-base font-semibold">
        Workload {index + 1}
        {line.label ? `: ${line.label}` : ""}
      </legend>
      <div className="clear-both grid gap-x-5 gap-y-4 sm:grid-cols-2 lg:grid-cols-4">
        <Field label="Provider and model">
          {(id) => (
            <>
              <select
                id={id}
                className={inputClass}
                value={line.modelId}
                onChange={(e) => {
                  const v = e.target.value;
                  if (v !== "custom") return onChange({ modelId: v, custom: undefined });
                  // Start from the prices of the model picked before, so the fields are never blank.
                  const prev = line.modelId === "custom" ? null : getModel(line.modelId);
                  onChange({
                    modelId: "custom",
                    custom: line.custom ?? {
                      name: "",
                      provider: "other",
                      inputPerM: prev?.inputPerM ?? 1,
                      outputPerM: prev?.outputPerM ?? 4,
                    },
                  });
                }}
              >
                {byProvider.map((g) => (
                  <optgroup key={g.name} label={g.name}>
                    {g.models.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name}
                      </option>
                    ))}
                  </optgroup>
                ))}
                <optgroup label="Not listed">
                  <option value="custom">Your own model…</option>
                </optgroup>
              </select>
              <InferredTag show={inferred("modelId")} />
            </>
          )}
        </Field>
        {line.modelId === "custom" && line.custom && (
          <CustomModelFields value={line.custom} onChange={(custom) => onChange({ custom })} />
        )}
        <Field label="Requests a month">
          {(id) => (
            <>
              <input
                id={id}
                type="number"
                inputMode="numeric"
                min={1}
                className={inputClass}
                aria-invalid={outOfRange(line.requestsPerMonth, LINE_LIMITS.requestsPerMonth)}
                max={LINE_LIMITS.requestsPerMonth}
                value={line.requestsPerMonth || ""}
                onChange={(e) => onChange({ requestsPerMonth: num(e.target.value) })}
              />
              <InferredTag show={inferred("requestsPerMonth")} />
            </>
          )}
        </Field>
        <Field label="Average input tokens per request" help="Prompt plus context. About 750 words is 1,000 tokens.">
          {(id) => (
            <>
              <input
                id={id}
                type="number"
                inputMode="numeric"
                min={1}
                className={inputClass}
                aria-invalid={outOfRange(line.avgInputTokens, LINE_LIMITS.avgInputTokens)}
                max={LINE_LIMITS.avgInputTokens}
                value={line.avgInputTokens || ""}
                onChange={(e) => onChange({ avgInputTokens: num(e.target.value) })}
              />
              <InferredTag show={inferred("avgInputTokens")} />
            </>
          )}
        </Field>
        <Field label="Average output tokens per request">
          {(id) => (
            <>
              <input
                id={id}
                type="number"
                inputMode="numeric"
                min={1}
                className={inputClass}
                aria-invalid={outOfRange(line.avgOutputTokens, LINE_LIMITS.avgOutputTokens)}
                max={LINE_LIMITS.avgOutputTokens}
                value={line.avgOutputTokens || ""}
                onChange={(e) => onChange({ avgOutputTokens: num(e.target.value) })}
              />
              <InferredTag show={inferred("avgOutputTokens")} />
            </>
          )}
        </Field>
        <Field label="Task type" className="lg:col-span-2">
          {(id) => (
            <>
              <select
                id={id}
                className={inputClass}
                value={line.task}
                onChange={(e) => onChange({ task: e.target.value as FormLine["task"] })}
              >
                {TASK_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {TASK_LABELS[t]}
                  </option>
                ))}
              </select>
              <InferredTag show={inferred("task")} />
            </>
          )}
        </Field>
        <div className="lg:col-span-2">
          <p id={`q-${line.id}`} className="text-sm font-medium">
            Quality bar
            <InferredTag show={inferred("quality")} />
          </p>
          <div role="radiogroup" aria-labelledby={`q-${line.id}`} className="mt-1 grid grid-cols-3 gap-1 rounded-xl border border-line bg-surface-2 p-1 text-[13px] leading-tight">
            {QUALITY_REQUIREMENTS.map((q) => (
              <button
                key={q}
                type="button"
                role="radio"
                aria-checked={line.quality === q}
                onClick={() => onChange({ quality: q })}
                className={`min-h-10 rounded-lg px-1.5 py-1 font-medium transition-colors ${line.quality === q ? "bg-accent text-white shadow-sm" : "text-muted hover:bg-surface hover:text-foreground"}`}
              >
                {QUALITY_LABELS[q]}
              </button>
            ))}
          </div>
        </div>
        <ShareField
          label="Repeated prefix"
          help="Share of each prompt that is the same every time, like a system prompt. Used for caching."
          value={line.cachedPrefixShare}
          inferred={inferred("cachedPrefixShare")}
          onChange={(v) => onChange({ cachedPrefixShare: v })}
        />
        <ShareField
          label="Can wait up to 24 hours"
          help="Share of requests that don't need an instant answer, like nightly jobs. Used for batch pricing."
          value={line.deferrableShare}
          inferred={inferred("deferrableShare")}
          onChange={(v) => onChange({ deferrableShare: v })}
        />
      </div>
      <div className="mt-4 flex items-center justify-between text-xs text-muted">
        <span className="num">
          {count(line.requestsPerMonth)} requests × {count(line.avgInputTokens + line.avgOutputTokens)} tokens
        </span>
        {canRemove && (
          <button type="button" onClick={onRemove} className="underline hover:text-foreground">
            Remove
          </button>
        )}
      </div>
    </fieldset>
  );
}

function ShareField({
  label,
  help,
  value,
  inferred,
  onChange,
}: {
  label: string;
  help: string;
  value: number;
  inferred: boolean;
  onChange: (v: number) => void;
}) {
  const id = useId();
  return (
    <div className="lg:col-span-2">
      <label htmlFor={id} className="block text-sm font-medium">
        {label}: <span className="num">{pct(value)}</span>
        <InferredTag show={inferred} />
      </label>
      <input
        id={id}
        type="range"
        min={0}
        max={100}
        step={5}
        value={Math.round(value * 100)}
        onChange={(e) => onChange(Number(e.target.value) / 100)}
        className="range mt-3"
        style={{ ["--fill" as string]: `${Math.round(value * 100)}%` }}
      />
      <p className="mt-1 text-xs text-muted">{help}</p>
    </div>
  );
}

function WordsTab({
  onLines,
  initialText,
}: {
  onLines: (lines: FormLine[], message: string, tone?: "info" | "warn") => void;
  initialText: string;
}) {
  const [text, setText] = useState(initialText.slice(0, INTAKE_MAX_CHARS));
  const [busy, setBusy] = useState(false);
  const [controller, setController] = useState<AbortController | null>(null);
  const id = useId();

  async function read() {
    const c = new AbortController();
    setController(c);
    setBusy(true);
    const timer = setTimeout(() => c.abort(), 25_000);
    try {
      const res = await fetch("/api/intake", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ text }),
        signal: c.signal,
      });
      const body = await res.json().catch(() => null);
      if (!res.ok) {
        onLines([], `${errorMessage(body, "Couldn't read that, so here's the manual form.")} Your description: "${text.slice(0, 160)}${text.length > 160 ? "…" : ""}"`, "warn");
        return;
      }
      const lines = ((body as { lines: FormLine[] }).lines ?? []).map((l) => ({ ...l, id: l.id ?? newId() }));
      onLines(lines, "Check these before we calculate. Fields marked Inferred are our best guess from your words.");
    } catch {
      onLines([], "That took too long, so here's the manual form. Nothing you typed was lost.", "warn");
    } finally {
      clearTimeout(timer);
      setBusy(false);
      setController(null);
    }
  }

  return (
    <section aria-label="Describe it in words" className="mt-6 max-w-3xl">
      <label htmlFor={id} className="block text-sm font-medium">
        Describe how you use LLMs
      </label>
      <textarea
        id={id}
        rows={6}
        maxLength={INTAKE_MAX_CHARS}
        value={text}
        onChange={(e) => setText(e.target.value)}
        className="mt-2 w-full rounded-xl border border-line bg-surface-2 p-3 text-sm"
        placeholder="Which models, roughly how many requests a month, how long your prompts are, and what the job is."
      />
      <p className="num mt-1 text-right text-xs text-muted">
        {text.length} / {INTAKE_MAX_CHARS}
      </p>
      <div className="mt-2 flex flex-wrap gap-2">
        {EXAMPLES.map((e) => (
          <button
            key={e}
            type="button"
            onClick={() => setText(e)}
            className="rounded-full border border-line px-3 py-1 text-left text-xs text-muted hover:border-accent hover:text-foreground"
          >
            Try: {e.slice(0, 60)}…
          </button>
        ))}
      </div>
      <div className="mt-6 flex items-center gap-4">
        <button
          type="button"
          disabled={busy || text.trim().length < 10}
          onClick={read}
          className="rounded-full bg-accent press px-5 py-3 font-medium text-white hover:opacity-90 disabled:opacity-50"
        >
          {busy ? "Reading your workload…" : "Read my workload"}
        </button>
        {busy && (
          <button type="button" className="text-sm underline" onClick={() => controller?.abort()}>
            Cancel
          </button>
        )}
      </div>
      <p className="mt-4 text-xs text-muted">
        An AI model only turns your words into form fields. The costs are worked out by plain code you can read.
      </p>
    </section>
  );
}

interface ImportSummary {
  from: string;
  to: string;
  days: number;
  totalRequests: number;
  totalInputTokens: number;
  totalOutputTokens: number;
  unknownModels: string[];
  missingRequestCounts: string[];
  models: { modelId: string; requests: number }[];
}

function UploadTab({ onLines }: { onLines: (lines: FormLine[], message: string, tone?: "info" | "warn") => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ summary: ImportSummary; lines: FormLine[] } | null>(null);
  const id = useId();

  async function upload(file: File) {
    setError(null);
    setResult(null);
    if (file.size > MAX_CSV_BYTES) {
      setError("The file is larger than 5 MB.");
      return;
    }
    setBusy(true);
    try {
      const form = new FormData();
      form.append("file", file);
      const res = await fetch("/api/import", { method: "POST", body: form });
      const body = await res.json().catch(() => null);
      if (!res.ok) {
        setError(errorMessage(body, "We couldn't read that file."));
        return;
      }
      setResult(body as { summary: ImportSummary; lines: FormLine[] });
    } catch {
      setError("The upload failed. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section aria-label="Upload usage" className="mt-6 max-w-3xl">
      <label
        htmlFor={id}
        className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-line px-6 py-10 text-center hover:border-accent"
      >
        <span className="font-medium">{busy ? "Reading your file…" : "Choose a usage CSV"}</span>
        <span className="mt-1 text-sm text-muted">OpenAI or Anthropic export, 5 MB max. Read once, never stored.</span>
        <input
          id={id}
          type="file"
          accept=".csv,text/csv"
          className="sr-only"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void upload(f);
          }}
        />
      </label>

      {error && (
        <p role="alert" className="mt-4 rounded-lg bg-warn-soft px-4 py-3 text-sm text-warn">
          {error}
        </p>
      )}

      {result && (
        <div className="mt-6 card p-5">
          <h2 className="font-semibold">What we found</h2>
          <dl className="mt-3 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
            <div>
              <dt className="text-muted">Dates</dt>
              <dd className="num">
                {result.summary.from} to {result.summary.to}
              </dd>
            </div>
            <div>
              <dt className="text-muted">Requests</dt>
              <dd className="num">{count(result.summary.totalRequests)}</dd>
            </div>
            <div>
              <dt className="text-muted">Input tokens</dt>
              <dd className="num">{count(result.summary.totalInputTokens)}</dd>
            </div>
            <div>
              <dt className="text-muted">Output tokens</dt>
              <dd className="num">{count(result.summary.totalOutputTokens)}</dd>
            </div>
          </dl>
          {result.summary.unknownModels.length > 0 && (
            <p className="mt-3 text-xs text-warn">
              Not in our price list, so left out: {result.summary.unknownModels.join(", ")}
            </p>
          )}
          {result.summary.missingRequestCounts.length > 0 && (
            <p className="mt-1 text-xs text-warn">
              No request counts for: {result.summary.missingRequestCounts.join(", ")}. Add those by hand.
            </p>
          )}
          <button
            type="button"
            disabled={result.lines.length === 0}
            onClick={() =>
              onLines(
                result.lines,
                "Filled from your export, scaled to a month. Set the task type, quality bar and wait share for each line.",
              )
            }
            className="mt-5 rounded-full bg-accent press px-5 py-3 font-medium text-white hover:opacity-90 disabled:opacity-50"
          >
            Use these numbers
          </button>
        </div>
      )}

      <details className="card card-static mt-8 p-4 text-sm sm:p-5">
        <summary className="cursor-pointer font-medium">What file works</summary>
        <p className="mt-2 text-muted">
          A usage export from your OpenAI or Anthropic console, with one row per day and model: a date, a model name,
          request counts and input and output tokens. The last 30 days gives the best monthly estimate. If the columns
          aren&apos;t recognised, we say which ones we expected instead of guessing.
        </p>
      </details>
    </section>
  );
}
