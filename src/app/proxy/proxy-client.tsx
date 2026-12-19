"use client";

import { useCallback, useEffect, useId, useState } from "react";
import { VerifyEmail } from "@/components/verify-email";
import { MODELS, PROVIDER_NAMES } from "@/lib/pricing/catalog";
import { api } from "@/lib/ui/api";
import { count, usd } from "@/lib/ui/format";

interface RoutingRule {
  enabled: boolean;
  maxInputTokens: number;
  targetModelId: string;
}

interface ProxyKey {
  id: string;
  last4: string;
  routingRule: RoutingRule | null;
  createdAt: string;
}

interface Stats {
  days: number;
  totals: { requests: number; spendUsd: number; avgLatencyMs: number };
  perDay: { day: string; spendUsd: number }[];
  perModel: { model: string; spendUsd: number }[];
  recommended: { currentMonthly: number; optimisedMonthly: number; monthlySaving: number } | null;
  recent: {
    at: string;
    provider: string;
    model: string;
    routed: boolean;
    inputTokens: number | null;
    outputTokens: number | null;
    costUsd: number | null;
    latencyMs: number | null;
    status: number | null;
  }[];
}

export function ProxyClient() {
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  const [keys, setKeys] = useState<ProxyKey[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [newKey, setNewKey] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [tick, setTick] = useState(0);
  const reload = useCallback(() => setTick((t) => t + 1), []);

  useEffect(() => {
    let live = true;
    api<{ keys: ProxyKey[] }>("/api/proxy/keys").then((res) => {
      if (!live) return;
      if (res.status === 401) {
        setSignedIn(false);
        return;
      }
      setSignedIn(true);
      if (!res.ok || !res.body) {
        setError(res.message);
        return;
      }
      setKeys(res.body.keys);
      setSelected((s) => (s && res.body!.keys.some((k) => k.id === s) ? s : (res.body!.keys[0]?.id ?? null)));
    });
    return () => {
      live = false;
    };
  }, [tick]);

  async function create() {
    setError("");
    const res = await api<{ id: string; key: string }>("/api/proxy/keys", { method: "POST" });
    if (!res.ok || !res.body) {
      setError(res.message);
      return;
    }
    setNewKey(res.body.key);
    setSelected(res.body.id);
    reload();
  }

  async function revoke(id: string) {
    if (!window.confirm("Revoke this proxy key? Apps using it will stop working.")) return;
    const res = await api(`/api/proxy/keys?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    if (!res.ok) setError(res.message);
    reload();
  }

  if (signedIn === null) return <p className="mt-8 text-muted">Checking whether you&apos;re signed in…</p>;
  if (!signedIn)
    return (
      <div className="mt-8">
        <VerifyEmail
          purpose="Proxy keys and their logs are tied to your email so only you can see them."
          points={[
            "Spend per day and per model, from your real calls",
            "An optional rule that sends easy requests to a cheaper model",
            "Only model, tokens, latency and cost are logged, never prompts or answers",
          ]}
        />
      </div>
    );

  const current = keys.find((k) => k.id === selected) ?? null;

  return (
    <div className="mt-8 space-y-8">
      {error && (
        <p role="alert" className="text-sm text-warn">
          {error}
        </p>
      )}

      <section aria-labelledby="keys" className="card card-static p-5 sm:p-6">
        <div className="flex items-center justify-between">
          <h2 id="keys" className="font-semibold">
            Proxy keys
          </h2>
          <button type="button" onClick={create} className="rounded-full bg-accent press px-4 py-2 text-sm font-medium text-white hover:opacity-90">
            Create proxy key
          </button>
        </div>
        {newKey && (
          <div role="status" className="mt-4 rounded-full bg-accent press-soft p-4 text-sm">
            <p className="font-medium text-link">Copy this key now. It won&apos;t be shown again.</p>
            <div className="mt-2 flex gap-2">
              <code className="flex-1 overflow-x-auto rounded bg-surface-2 px-3 py-2 font-mono">{newKey}</code>
              <button type="button" className="rounded-lg border border-line bg-surface-2 px-3 text-sm" onClick={() => void navigator.clipboard.writeText(newKey)}>
                Copy
              </button>
            </div>
          </div>
        )}
        {keys.length === 0 ? (
          <p className="mt-3 text-sm text-muted">No keys yet. Create one to get started.</p>
        ) : (
          <ul className="mt-4 divide-y divide-line">
            {keys.map((k) => (
              <li key={k.id} className="flex items-center justify-between py-3 text-sm">
                <label className="flex items-center gap-3">
                  <input type="radio" name="proxy-key" checked={selected === k.id} onChange={() => setSelected(k.id)} />
                  Key ending <span className="font-mono">{k.last4}</span>
                  {k.routingRule?.enabled && <span className="rounded bg-accent-soft px-1.5 py-0.5 text-xs text-link">routing on</span>}
                </label>
                <button type="button" className="text-warn underline" onClick={() => void revoke(k.id)}>
                  Revoke
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <Setup />

      {current && (
        <>
          <Dashboard keyId={current.id} />
          <Routing proxyKey={current} onSaved={reload} />
        </>
      )}
    </div>
  );
}

function Setup() {
  const [origin, setOrigin] = useState("https://your-tallymind-domain");
  useEffect(() => {
    // Read once after mount; the server render can't know the site's address.
    const o = window.location.origin;
    queueMicrotask(() => setOrigin(o));
  }, []);
  const openai = `from openai import OpenAI

client = OpenAI(
    base_url="${origin}/api/proxy/openai/v1",
    api_key=OPENAI_API_KEY,  # your own key, forwarded, never stored
    default_headers={"x-tallymind-key": TALLYMIND_PROXY_KEY},
)`;
  const anthropic = `import anthropic

client = anthropic.Anthropic(
    base_url="${origin}/api/proxy/anthropic",
    api_key=ANTHROPIC_API_KEY,  # your own key, forwarded, never stored
    default_headers={"x-tallymind-key": TALLYMIND_PROXY_KEY},
)`;
  return (
    <section aria-labelledby="setup" className="card card-static p-5 sm:p-6">
      <h2 id="setup" className="font-semibold">
        Set it up in two lines
      </h2>
      <p className="mt-1 text-sm text-muted">Change the base URL and add your proxy key as a header. Streaming works as before.</p>
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <Snippet title="OpenAI SDK (Python)" code={openai} />
        <Snippet title="Anthropic SDK (Python)" code={anthropic} />
      </div>
      <p className="mt-3 text-xs text-muted">
        Streamed OpenAI chat calls work as they are: the proxy asks OpenAI for the token counts it needs.
      </p>
    </section>
  );
}

function Snippet({ title, code }: { title: string; code: string }) {
  return (
    <figure>
      <figcaption className="mb-1 flex items-center justify-between text-xs text-muted">
        {title}
        <button type="button" className="underline" onClick={() => void navigator.clipboard.writeText(code)}>
          Copy
        </button>
      </figcaption>
      <pre className="overflow-x-auto rounded-lg bg-slate-900 p-4 text-xs leading-relaxed text-slate-100">
        <code>{code}</code>
      </pre>
    </figure>
  );
}

function Dashboard({ keyId }: { keyId: string }) {
  const [stats, setStats] = useState<Stats | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let live = true;
    api<Stats>(`/api/proxy/stats?id=${encodeURIComponent(keyId)}&days=30`).then((res) => {
      if (!live) return;
      if (res.ok && res.body) {
        setStats(res.body);
        setError("");
      } else setError(res.message);
    });
    return () => {
      live = false;
    };
  }, [keyId]);

  if (error)
    return (
      <p role="alert" className="text-sm text-warn">
        {error}
      </p>
    );
  if (!stats) return <p className="text-sm text-muted">Loading the last 30 days…</p>;
  if (stats.totals.requests === 0)
    return (
      <section className="rounded-xl border border-dashed border-line p-6 text-center text-sm text-muted">
        No traffic through this key in the last 30 days. Send one request with the snippet above and refresh.
      </section>
    );

  const maxDay = Math.max(...stats.perDay.map((d) => d.spendUsd), 0.000001);
  const barW = 700 / Math.max(stats.perDay.length, 1);

  return (
    <section aria-labelledby="dash" className="space-y-6">
      <h2 id="dash" className="text-xl font-semibold">
        Last {stats.days} days
      </h2>
      <dl className="grid gap-4 sm:grid-cols-3">
        <div className="card p-4">
          <dt className="text-sm text-muted">Spend</dt>
          <dd className="num text-2xl font-semibold">{usd(stats.totals.spendUsd)}</dd>
        </div>
        <div className="card p-4">
          <dt className="text-sm text-muted">Requests</dt>
          <dd className="num text-2xl font-semibold">{count(stats.totals.requests)}</dd>
        </div>
        <div className="card p-4">
          <dt className="text-sm text-muted">Average latency</dt>
          <dd className="num text-2xl font-semibold">{count(stats.totals.avgLatencyMs)} ms</dd>
        </div>
      </dl>

      {stats.recommended && stats.recommended.monthlySaving > 0 && (
        <p className="rounded-xl bg-accent-soft p-4 text-sm text-link">
          On the recommended models, this traffic would cost about {usd(stats.recommended.optimisedMonthly)} a month instead
          of {usd(stats.recommended.currentMonthly)}, saving {usd(stats.recommended.monthlySaving)} a month.
        </p>
      )}

      <figure className="card p-5">
        <figcaption className="text-sm font-medium">Spend per day</figcaption>
        <svg viewBox="0 0 720 160" role="img" aria-label="Spend per day" className="mt-3 w-full">
          {stats.perDay.map((d, i) => {
            const h = (d.spendUsd / maxDay) * 130;
            return (
              <rect key={d.day} x={10 + i * barW} y={140 - h} width={Math.max(2, barW - 3)} height={h} rx={2} fill="var(--accent)">
                <title>{`${d.day}: ${usd(d.spendUsd)}`}</title>
              </rect>
            );
          })}
          <line x1={10} x2={710} y1={140} y2={140} stroke="var(--line)" />
        </svg>
        <p className="num mt-1 flex justify-between text-xs text-muted">
          <span>{stats.perDay[0]?.day}</span>
          <span>{stats.perDay.at(-1)?.day}</span>
        </p>
      </figure>

      <div className="grid gap-6 md:grid-cols-2">
        <div className="card p-5">
          <h3 className="text-sm font-medium">Spend by model</h3>
          <ul className="mt-3 space-y-2 text-sm">
            {stats.perModel.map((m) => (
              <li key={m.model} className="flex justify-between">
                <span>{m.model}</span>
                <span className="num">{usd(m.spendUsd)}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="overflow-x-auto card card-static p-5">
          <h3 className="text-sm font-medium">Latest requests</h3>
          <table className="mt-3 w-full text-left text-xs">
            <thead className="text-muted">
              <tr>
                <th className="py-1 font-medium">Time</th>
                <th className="py-1 font-medium">Model</th>
                <th className="py-1 font-medium">Tokens</th>
                <th className="py-1 font-medium">Cost</th>
                <th className="py-1 font-medium">ms</th>
              </tr>
            </thead>
            <tbody>
              {stats.recent.slice(0, 12).map((r, i) => (
                <tr key={`${r.at}-${i}`} className="border-t border-line">
                  <td className="py-1">{new Date(r.at).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })}</td>
                  <td className="py-1">
                    {r.model}
                    {r.routed && <span className="ml-1 text-link">routed</span>}
                  </td>
                  <td className="num py-1">{count((r.inputTokens ?? 0) + (r.outputTokens ?? 0))}</td>
                  <td className="num py-1">{r.costUsd === null ? "—" : usd(r.costUsd)}</td>
                  <td className="num py-1">{r.latencyMs ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}

function Routing({ proxyKey, onSaved }: { proxyKey: ProxyKey; onSaved: () => void }) {
  const ids = { enabled: useId(), max: useId(), target: useId() };
  const rule = proxyKey.routingRule;
  const [enabled, setEnabled] = useState(rule?.enabled ?? false);
  const [maxInput, setMaxInput] = useState(rule?.maxInputTokens ?? 500);
  const [target, setTarget] = useState(rule?.targetModelId ?? "gpt-6-luna");
  const [message, setMessage] = useState("");
  const routable = MODELS.filter((m) => m.provider === "openai" || m.provider === "anthropic");

  async function save() {
    const res = await api("/api/proxy/keys", {
      method: "PATCH",
      body: JSON.stringify({ id: proxyKey.id, routingRule: { enabled, maxInputTokens: maxInput, targetModelId: target } }),
    });
    setMessage(res.ok ? "Saved." : res.message);
    if (res.ok) onSaved();
  }

  return (
    <section aria-labelledby="routing" className="card card-static p-5 sm:p-6">
      <h2 id="routing" className="font-semibold">
        Routing rule
      </h2>
      <p className="mt-1 text-sm text-muted">
        Send short requests to a cheaper model from the same provider. Off by default; your key can only call its own
        provider, so cross-provider routes are skipped.
      </p>
      <div className="mt-4 grid gap-4 sm:grid-cols-3">
        <label htmlFor={ids.enabled} className="flex items-center gap-2 text-sm font-medium">
          <input id={ids.enabled} type="checkbox" checked={enabled} onChange={(e) => setEnabled(e.target.checked)} />
          Routing on
        </label>
        <div>
          <label htmlFor={ids.max} className="block text-sm font-medium">
            Up to this many input tokens
          </label>
          <input
            id={ids.max}
            type="number"
            min={1}
            max={200000}
            value={maxInput}
            onChange={(e) => setMaxInput(Math.max(1, Math.round(Number(e.target.value) || 1)))}
            className="num mt-1 w-full rounded-full border border-line press px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label htmlFor={ids.target} className="block text-sm font-medium">
            Goes to
          </label>
          <select id={ids.target} value={target} onChange={(e) => setTarget(e.target.value)} className="mt-1 w-full rounded-full border border-line press px-3 py-2 text-sm">
            {(["openai", "anthropic"] as const).map((p) => (
              <optgroup key={p} label={PROVIDER_NAMES[p]}>
                {routable
                  .filter((m) => m.provider === p)
                  .map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  ))}
              </optgroup>
            ))}
          </select>
        </div>
      </div>
      <div className="mt-4 flex items-center gap-3">
        <button type="button" onClick={save} className="rounded-full bg-accent press px-4 py-2 text-sm font-medium text-white hover:opacity-90">
          Save rule
        </button>
        {message && <span className="text-sm text-muted">{message}</span>}
      </div>
    </section>
  );
}
