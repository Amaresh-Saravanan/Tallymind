"use client";

import { useId, useState } from "react";
import { api } from "@/lib/ui/api";

/** Step one for anything that keeps data over time: a one-time sign-in link by email. */
export function VerifyEmail({ purpose }: { purpose: string }) {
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

  if (state === "sent") {
    return (
      <div role="status" className="rounded-xl border border-line p-5">
        <p className="font-medium">Check your inbox</p>
        <p className="mt-1 text-sm text-muted">
          We sent a sign-in link to {email}. It works once and expires in 15 minutes.
        </p>
      </div>
    );
  }

  return (
    <form
      className="rounded-xl border border-line p-5"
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
          className="w-full rounded-lg border border-line px-3 py-2 text-sm"
        />
        <button
          type="submit"
          disabled={state === "sending"}
          className="rounded-lg bg-accent px-4 py-2 text-sm font-medium whitespace-nowrap text-white disabled:opacity-50"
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
}
