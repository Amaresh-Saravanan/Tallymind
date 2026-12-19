"use client";

import { useId, useState } from "react";
import { api } from "@/lib/ui/api";
import { Icon } from "./icon";

/** Step one for anything that keeps data over time: a one-time sign-in link by email. */
export function VerifyEmail({ purpose, points }: { purpose: string; points?: string[] }) {
  const id = useId();
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [message, setMessage] = useState("");

  async function send() {
    setState("sending");
    const res = await api("/api/auth/link", { method: "POST", body: JSON.stringify({ email }) });
    if (res.ok) setState("sent");
    else {
      setMessage(res.message);
      setState("error");
    }
  }

  const form = state === "sent" ? (
      <div role="status" className="card card-static p-5 sm:p-6">
        <p className="font-medium">Check your inbox</p>
        <p className="mt-1 text-sm text-muted">
          We sent a sign-in link to {email}. It works once and expires in 15 minutes.
        </p>
      </div>
  ) : (
    <form
      className="card card-static p-5 sm:p-6"
      onSubmit={(e) => {
        e.preventDefault();
        void send();
      }}
    >
      <p className="font-medium">Verify your email</p>
      <p className="mt-1 text-sm text-muted">{purpose}</p>
      <label htmlFor={id} className="mt-4 block text-sm font-medium">
        Email
      </label>
      <div className="mt-1 flex flex-col gap-3 sm:flex-row">
        <input
          id={id}
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="min-h-11 w-full rounded-full border border-line bg-surface-2 px-4 text-sm"
        />
        <button
          type="submit"
          disabled={state === "sending"}
          className="min-h-11 rounded-full bg-accent press px-5 text-sm font-medium whitespace-nowrap text-white disabled:opacity-50"
        >
          {state === "sending" ? "Sending…" : "Send link"}
        </button>
      </div>
      {state === "error" && (
        <p role="alert" className="mt-2 text-sm text-warn">
          {message}
        </p>
      )}
    </form>
  );

  if (!points?.length) return form;
  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
      {form}
      <div className="card card-static p-5 sm:p-6">
        <p className="text-sm font-medium text-muted">Once you&apos;re in</p>
        <ul className="mt-4 space-y-4">
          {points.map((p) => (
            <li key={p} className="flex gap-3">
              <span className="mt-0.5 inline-flex h-7 w-7 flex-none items-center justify-center rounded-lg bg-accent-soft text-link">
                <Icon name="Check" size={16} />
              </span>
              <span>{p}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
