"use client";

import { useId, useRef, useState } from "react";

type Variant = "save" | "call" | "alerts";

const COPY: Record<Variant, { button: string; title: string; body: string }> = {
  save: {
    button: "Email me this report",
    title: "Save this report",
    body: "We'll email you the link. Your email and company never appear on the public page.",
  },
  call: {
    button: "Talk to Meterline",
    title: "Capture more of this saving",
    body: "Leave your email and Meterline will get in touch about committed capacity. You'll also get this report.",
  },
  alerts: {
    button: "Tell me when prices drop",
    title: "Price-drop alerts for your stack",
    body: "We'll email you this report now, and Tallymind can tell you when prices for your models change.",
  },
};

export function SaveReport({ reportId, variant }: { reportId: string; variant: Variant }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle");
  const [message, setMessage] = useState("");
  const ids = { email: useId(), company: useId(), role: useId(), band: useId() };
  const copy = COPY[variant];

  async function submit(form: FormData) {
    setState("sending");
    const field = (k: string) => {
      const v = String(form.get(k) ?? "").trim();
      return v === "" ? undefined : v;
    };
    try {
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          reportId,
          email: field("email"),
          company: field("company"),
          role: field("role"),
          spendBand: field("spendBand"),
        }),
      });
      const body = await res.json().catch(() => null);
      if (!res.ok) {
        setMessage(body?.error?.message ?? "That didn't work. Please try again.");
        setState("error");
        return;
      }
      setMessage(
        body?.emailed
          ? `Sent to ${field("email")}. The report link is in the email.`
          : "Saved. The email couldn't be sent just now, but this page's link works any time.",
      );
      setState("done");
    } catch {
      setMessage("That didn't work. Check your connection and try again.");
      setState("error");
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => dialog.current?.showModal()}
        className="rounded-md bg-accent press px-5 py-3 font-medium text-accent-ink"
      >
        {copy.button}
      </button>
      <dialog ref={dialog} aria-labelledby={`${ids.email}-title`} className="m-auto w-full max-w-md rounded-2xl p-0 backdrop:bg-black/40">
        <form
          className="p-6"
          onSubmit={(e) => {
            e.preventDefault();
            void submit(new FormData(e.currentTarget));
          }}
        >
          <h2 id={`${ids.email}-title`} className="text-xl tracking-[-0.01em]">{copy.title}</h2>
          <p className="mt-1 text-sm text-muted">{copy.body}</p>
          {state === "done" ? (
            <p role="status" className="mt-5 rounded-xl bg-accent-soft px-4 py-3 text-sm text-link">{message}</p>
          ) : (
            <div className="mt-5 space-y-4">
              <div>
                <label htmlFor={ids.email} className="block text-sm font-medium">Work email</label>
                <input id={ids.email} name="email" type="email" required autoComplete="email" className="mt-1 w-full rounded-[10px] border border-line bg-surface-2 px-3 py-2 text-sm" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor={ids.company} className="block text-sm font-medium">Company <span className="text-muted">(optional)</span></label>
                  <input id={ids.company} name="company" maxLength={120} className="mt-1 w-full rounded-[10px] border border-line bg-surface-2 px-3 py-2 text-sm" />
                </div>
                <div>
                  <label htmlFor={ids.role} className="block text-sm font-medium">Role <span className="text-muted">(optional)</span></label>
                  <input id={ids.role} name="role" maxLength={80} className="mt-1 w-full rounded-[10px] border border-line bg-surface-2 px-3 py-2 text-sm" />
                </div>
              </div>
              <div>
                <label htmlFor={ids.band} className="block text-sm font-medium">Monthly LLM spend <span className="text-muted">(optional)</span></label>
                <select id={ids.band} name="spendBand" defaultValue="" className="mt-1 w-full rounded-[10px] border border-line bg-surface-2 px-3 py-2 text-sm">
                  <option value="">Prefer not to say</option>
                  <option value="<1k">Under $1,000</option>
                  <option value="1k-5k">$1,000 to $5,000</option>
                  <option value="5k-20k">$5,000 to $20,000</option>
                  <option value="20k-50k">$20,000 to $50,000</option>
                  <option value="50k+">Over $50,000</option>
                </select>
              </div>
              {state === "error" && <p role="alert" className="text-sm text-warn">{message}</p>}
            </div>
          )}
          <div className="mt-6 flex justify-end gap-3">
            <button type="button" onClick={() => dialog.current?.close()} className="rounded-lg px-4 py-2 text-sm hover:bg-surface">
              {state === "done" ? "Close" : "Cancel"}
            </button>
            {state !== "done" && (
              <button type="submit" disabled={state === "sending"} className="rounded-md bg-accent press px-4 py-2 text-sm font-medium text-accent-ink disabled:opacity-50">
                {state === "sending" ? "Sending…" : "Send"}
              </button>
            )}
          </div>
        </form>
      </dialog>
    </>
  );
}

export function ShareRow({ url, text }: { url: string; text: string }) {
  const [copied, setCopied] = useState(false);
  const enc = encodeURIComponent;
  return (
    <div className="flex flex-wrap items-center gap-3 text-sm">
      <button
        type="button"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(url);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
          } catch {
            setCopied(false);
          }
        }}
        className="rounded-md border border-foreground press px-3 py-2 hover:bg-wash"
      >
        {copied ? "Link copied" : "Copy link"}
      </button>
      <a className="rounded-md border border-foreground press px-3 py-2 hover:bg-wash" href={`https://x.com/intent/post?text=${enc(text)}&url=${enc(url)}`} target="_blank" rel="noopener noreferrer">
        Share on X
      </a>
      <a className="rounded-md border border-foreground press px-3 py-2 hover:bg-wash" href={`https://www.linkedin.com/sharing/share-offsite/?url=${enc(url)}`} target="_blank" rel="noopener noreferrer">
        Share on LinkedIn
      </a>
    </div>
  );
}
