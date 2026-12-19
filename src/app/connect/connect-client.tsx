"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useId, useState } from "react";
import { VerifyEmail } from "@/components/verify-email";
import { api } from "@/lib/ui/api";
import { count } from "@/lib/ui/format";

interface Connection {
  id: string;
  provider: "openai" | "anthropic";
  last4: string;
  status: string;
  lastSyncAt: string | null;
  createdAt: string;
}

const STATUS_NOTES: Record<string, { tone: "ok" | "warn"; text: string }> = {
  verified: { tone: "ok", text: "Email verified. You can connect a usage key now." },
  expired: { tone: "warn", text: "That sign-in link has expired or was already used. Send a new one." },
  invalid: { tone: "warn", text: "That sign-in link isn't valid. Send a new one." },
};

const PROVIDER_LABEL = { openai: "OpenAI", anthropic: "Anthropic" } as const;

function when(iso: string | null): string {
  if (!iso) return "not yet";
  return new Date(iso).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}

export function ConnectClient() {
  const params = useSearchParams();
  const note = STATUS_NOTES[params.get("status") ?? ""];
  const token = params.get("token");
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  const [connections, setConnections] = useState<Connection[]>([]);
  const [error, setError] = useState<string | null>(null);

  const [tick, setTick] = useState(0);
  const load = useCallback(() => setTick((t) => t + 1), []);

  useEffect(() => {
    let live = true;
    api<{ connections: Connection[] }>("/api/connections").then((res) => {
      if (!live) return;
      if (res.status === 401) {
        setSignedIn(false);
        return;
      }
      setSignedIn(true);
      if (!res.ok || !res.body) setError(res.message);
      else setConnections(res.body.connections);
    });
    return () => {
      live = false;
    };
  }, [tick]);

  // Arrived from the emailed link: one press uses it. Opening the link alone never signs in,
  // so a mail scanner that opens it first can't use it up.
  if (token)
    return (
      <form method="post" action="/api/auth/verify" className="card card-static mt-8 max-w-xl p-5 sm:p-6">
        <h2 className="text-xl font-semibold">Finish signing in</h2>
        <p className="mt-2 text-sm text-muted">Press the button to confirm it&apos;s you. The link works once and expires 15 minutes after it was sent.</p>
        <input type="hidden" name="token" value={token} />
        <button type="submit" className="press mt-5 inline-flex min-h-11 items-center rounded-full bg-accent px-6 font-medium text-white">
          Sign me in
        </button>
      </form>
    );

  return (
    <div className="mt-8 space-y-6">
      {note && (
        <p
          role="status"
          className={`rounded-lg px-4 py-3 text-sm ${note.tone === "ok" ? "bg-accent-soft text-link" : "bg-warn-soft text-warn"}`}
        >
          {note.text}
        </p>
      )}

      <section className="rounded-xl bg-surface p-5 text-sm">
        <h2 className="text-xl tracking-[-0.01em]">Before you paste a key</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-muted">
          <li>
            OpenAI and Anthropic only share usage with admin-level keys (an OpenAI Admin key, or an Anthropic Admin API
            key starting with sk-ant-admin). A normal API key won&apos;t work.
          </li>
          <li>Tallymind encrypts the key (AES-256-GCM) before storing it, never shows it again, and only reads usage with it.</li>
          <li>You can delete the key and all its usage data here at any time, and revoke it in your provider&apos;s console.</li>
          <li>
            Rather not share a key? <Link className="underline" href="/estimate?tab=upload">Upload a usage export</Link>{" "}
            instead.
          </li>
        </ul>
      </section>

      {signedIn === null && <p className="text-muted">Checking whether you&apos;re signed in…</p>}

      {signedIn === false && (
        <VerifyEmail
          purpose="A usage key is tied to your email so only you can see or delete it. No password needed."
          points={[
            "Your last 30 days of usage, turned into a savings report",
            "A fresh check every night and a summary email every Monday",
            "Your key is encrypted, only its last 4 characters are shown, and it deletes in one click",
          ]}
        />
      )}

      {signedIn && (
        <>
          {error && (
            <p role="alert" className="text-sm text-warn">
              {error}
            </p>
          )}
          <AddKey onAdded={load} />
          <section aria-labelledby="connected">
            <h2 id="connected" className="text-2xl tracking-[-0.015em]">
              Connected accounts
            </h2>
            {connections.length === 0 ? (
              <p className="mt-2 text-sm text-muted">None yet.</p>
            ) : (
              <ul className="mt-3 space-y-3">
                {connections.map((c) => (
                  <ConnectionRow key={c.id} connection={c} onChange={load} />
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </div>
  );
}

function AddKey({ onAdded }: { onAdded: () => void }) {
  const ids = { provider: useId(), key: useId() };
  const [provider, setProvider] = useState<"openai" | "anthropic">("openai");
  const [key, setKey] = useState("");
  const [state, setState] = useState<"idle" | "busy" | "error">("idle");
  const [message, setMessage] = useState("");
  const [result, setResult] = useState<{ reportId: string | null; totalRequests?: number } | null>(null);

  async function add() {
    setState("busy");
    setResult(null);
    const res = await api<{ reportId: string | null; summary?: { totalRequests: number } }>("/api/connections", {
      method: "POST",
      body: JSON.stringify({ provider, key }),
    });
    setKey(""); // Never keep the key in the page longer than the request.
    if (!res.ok || !res.body) {
      setMessage(res.message);
      setState("error");
      return;
    }
    setResult({ reportId: res.body.reportId, totalRequests: res.body.summary?.totalRequests });
    setState("idle");
    onAdded();
  }

  return (
    <form
      className="card card-static p-5 sm:p-6"
      onSubmit={(e) => {
        e.preventDefault();
        void add();
      }}
    >
      <h2 className="text-xl tracking-[-0.01em]">Add a usage key</h2>
      <div className="mt-4 grid gap-4 sm:grid-cols-[180px_1fr]">
        <div>
          <label htmlFor={ids.provider} className="block text-sm font-medium">
            Provider
          </label>
          <select
            id={ids.provider}
            value={provider}
            onChange={(e) => setProvider(e.target.value as "openai" | "anthropic")}
            className="mt-1 w-full rounded-[10px] border border-line bg-surface-2 px-3 py-2 text-sm"
          >
            <option value="openai">OpenAI</option>
            <option value="anthropic">Anthropic</option>
          </select>
        </div>
        <div>
          <label htmlFor={ids.key} className="block text-sm font-medium">
            Admin key
          </label>
          <input
            id={ids.key}
            type="password"
            autoComplete="off"
            spellCheck={false}
            required
            minLength={20}
            value={key}
            onChange={(e) => setKey(e.target.value)}
            className="mt-1 w-full rounded-[10px] border border-line bg-surface-2 px-3 py-2 font-mono text-sm"
          />
        </div>
      </div>
      <button
        type="submit"
        disabled={state === "busy"}
        className="mt-4 rounded-md bg-accent press px-4 py-2 text-sm font-medium text-accent-ink disabled:opacity-50"
      >
        {state === "busy" ? "Testing the key and pulling 30 days…" : "Connect and pull 30 days"}
      </button>
      {state === "error" && (
        <p role="alert" className="mt-2 text-sm text-warn">
          {message}
        </p>
      )}
      {result && (
        <p role="status" className="mt-3 text-sm">
          Connected.{" "}
          {result.reportId ? (
            <>
              <Link className="font-medium text-link underline" href={`/r/${result.reportId}`}>
                Open your 30-day report
              </Link>
              {result.totalRequests !== undefined && <> from {count(result.totalRequests)} requests.</>}
            </>
          ) : (
            "No usage came back for the last 30 days, so there's no report yet. The nightly sync will keep checking."
          )}
        </p>
      )}
    </form>
  );
}

function ConnectionRow({ connection: c, onChange }: { connection: Connection; onChange: () => void }) {
  const [busy, setBusy] = useState<"sync" | "delete" | null>(null);
  const [message, setMessage] = useState("");

  async function sync() {
    setBusy("sync");
    const res = await api("/api/connections/sync", { method: "POST", body: JSON.stringify({ id: c.id }) });
    setMessage(res.ok ? "Synced." : res.message);
    setBusy(null);
    onChange();
  }

  async function remove() {
    if (!window.confirm(`Delete the ${PROVIDER_LABEL[c.provider]} key ending ${c.last4} and all its usage data?`)) return;
    setBusy("delete");
    const res = await api(`/api/connections?id=${encodeURIComponent(c.id)}`, { method: "DELETE" });
    if (!res.ok) setMessage(res.message);
    setBusy(null);
    onChange();
  }

  return (
    <li className="flex flex-col gap-3 card p-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <p className="font-medium">
          {PROVIDER_LABEL[c.provider]} key ending <span className="font-mono">{c.last4}</span>
          {c.status !== "active" && <span className="ml-2 text-sm text-warn">({c.status})</span>}
        </p>
        <p className="text-sm text-muted">Last sync: {when(c.lastSyncAt)}. Next sync: tonight.</p>
        {message && <p className="mt-1 text-sm text-muted">{message}</p>}
      </div>
      <div className="flex gap-2">
        <button type="button" onClick={sync} disabled={busy !== null} className="rounded-md border border-foreground press px-3 py-2 text-sm hover:bg-wash disabled:opacity-50">
          {busy === "sync" ? "Syncing…" : "Sync now"}
        </button>
        <button type="button" onClick={remove} disabled={busy !== null} className="rounded-md border border-foreground press px-3 py-2 text-sm text-warn hover:border-warn disabled:opacity-50">
          {busy === "delete" ? "Deleting…" : "Delete key and data"}
        </button>
      </div>
    </li>
  );
}
