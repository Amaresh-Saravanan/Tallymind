"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { VerifyEmail } from "@/components/verify-email";
import { api } from "@/lib/ui/api";

interface Connection {
  id: string;
  provider: string;
  last4: string;
  lastSyncAt: string | null;
}

interface ProxyKey {
  id: string;
  last4: string;
  createdAt: string;
}

export function AccountClient() {
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  const [connections, setConnections] = useState<Connection[]>([]);
  const [keys, setKeys] = useState<ProxyKey[]>([]);
  const [me, setMe] = useState<{ email: string; savedReportEmails: number } | null>(null);
  const [error, setError] = useState("");
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let live = true;
    Promise.all([
      api<{ connections: Connection[] }>("/api/connections"),
      api<{ keys: ProxyKey[] }>("/api/proxy/keys"),
      api<{ email: string; savedReportEmails: number }>("/api/account"),
    ]).then(([c, k, a]) => {
      if (!live) return;
      if (c.status === 401 || k.status === 401) {
        setSignedIn(false);
        return;
      }
      setSignedIn(true);
      if (c.ok && c.body) setConnections(c.body.connections);
      if (k.ok && k.body) setKeys(k.body.keys);
      if (a.ok && a.body) setMe(a.body);
      if (!c.ok || !k.ok) setError(c.ok ? k.message : c.message);
    });
    return () => {
      live = false;
    };
  }, [tick]);

  async function remove(path: string, label: string) {
    if (!window.confirm(`Delete ${label}? This can't be undone.`)) return;
    const res = await api(path, { method: "DELETE" });
    if (!res.ok) setError(res.message);
    setTick((t) => t + 1);
  }

  async function signOut() {
    await api("/api/auth/signout", { method: "POST" });
    setSignedIn(false);
  }

  async function deleteAll() {
    if (!window.confirm("Delete your email, every usage key and its synced usage, every proxy key and its logs, and every report email request? This can't be undone.")) return;
    const res = await api("/api/account", { method: "DELETE" });
    if (!res.ok) return setError(res.message);
    setSignedIn(false);
  }

  if (signedIn === null) return <p className="mt-8 text-muted">Checking whether you&apos;re signed in…</p>;
  if (!signedIn)
    return (
      <div className="mt-8">
        <VerifyEmail
          purpose="We'll email you a link. Once you open it, this page lists what we keep for you."
          points={[
            "Every usage key you've connected",
            "Your synced usage and your proxy keys",
            "A delete button next to each item",
          ]}
        />
      </div>
    );

  return (
    <div className="mt-8 space-y-8">
      {error && (
        <p role="alert" className="text-sm text-warn">
          {error}
        </p>
      )}
      <section aria-labelledby="usage-keys" className="card card-static p-5 sm:p-6">
        <div className="flex items-center justify-between">
          <h2 id="usage-keys" className="text-xl tracking-[-0.01em]">
            Usage keys
          </h2>
          <Link href="/connect" className="text-sm text-link underline">
            Manage
          </Link>
        </div>
        {connections.length === 0 ? (
          <p className="mt-3 text-sm text-muted">None connected.</p>
        ) : (
          <ul className="mt-3 divide-y divide-line text-sm">
            {connections.map((c) => (
              <li key={c.id} className="flex items-center justify-between py-3">
                <span>
                  {c.provider === "openai" ? "OpenAI" : "Anthropic"} key ending <span className="font-mono">{c.last4}</span>
                  <span className="ml-2 text-muted">
                    {c.lastSyncAt ? `synced ${new Date(c.lastSyncAt).toLocaleDateString()}` : "not synced yet"}
                  </span>
                </span>
                <button type="button" className="text-warn underline" onClick={() => void remove(`/api/connections?id=${encodeURIComponent(c.id)}`, "this key and its synced usage")}>
                  Delete
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
      <section aria-labelledby="proxy-keys" className="card card-static p-5 sm:p-6">
        <div className="flex items-center justify-between">
          <h2 id="proxy-keys" className="text-xl tracking-[-0.01em]">
            Proxy keys
          </h2>
          <Link href="/proxy" className="text-sm text-link underline">
            Manage
          </Link>
        </div>
        {keys.length === 0 ? (
          <p className="mt-3 text-sm text-muted">None active.</p>
        ) : (
          <ul className="mt-3 divide-y divide-line text-sm">
            {keys.map((k) => (
              <li key={k.id} className="flex items-center justify-between py-3">
                <span>
                  Key ending <span className="font-mono">{k.last4}</span>
                  <span className="ml-2 text-muted">created {new Date(k.createdAt).toLocaleDateString()}</span>
                </span>
                <button type="button" className="text-warn underline" onClick={() => void remove(`/api/proxy/keys?id=${encodeURIComponent(k.id)}`, "this proxy key")}>
                  Revoke
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
      <section aria-labelledby="your-email" className="card card-static p-5 sm:p-6">
        <h2 id="your-email" className="font-semibold">
          Your email
        </h2>
        <p className="mt-3 text-sm">
          {me ? (
            <>
              Signed in as <span className="font-medium">{me.email}</span>.{" "}
              <span className="text-muted">
                {me.savedReportEmails === 0
                  ? "No report emails saved."
                  : `${me.savedReportEmails} report email request${me.savedReportEmails === 1 ? "" : "s"} saved.`}
              </span>
            </>
          ) : (
            <span className="text-muted">Signed in.</span>
          )}
        </p>
        <div className="mt-4 flex flex-wrap gap-5 text-sm">
          <button type="button" className="underline" onClick={() => void signOut()}>
            Sign out
          </button>
          <button type="button" className="text-warn underline" onClick={() => void deleteAll()}>
            Delete everything for this email
          </button>
        </div>
      </section>
      <p className="text-sm text-muted">
        Reports you made are public by link and hold no email or company. Read <Link href="/privacy" className="underline">what we store</Link>.
      </p>
    </div>
  );
}
