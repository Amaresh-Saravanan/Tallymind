import { emailApiUrl } from "../upstream";

export interface Email {
  to: string;
  subject: string;
  html: string;
  text: string;
}

export type SendResult = { ok: true } | { ok: false; reason: string };

/** Sends through Resend's HTTP API. With no key set (local dev) it reports `not_configured` instead of throwing. */
export async function sendEmail(email: Email, fetchImpl: typeof fetch = fetch): Promise<SendResult> {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!key || !from) return { ok: false, reason: "not_configured" };
  try {
    const res = await fetchImpl(emailApiUrl(), {
      method: "POST",
      headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
      body: JSON.stringify({ from, to: [email.to], subject: email.subject, html: email.html, text: email.text }),
    });
    return res.ok ? { ok: true } : { ok: false, reason: `resend_${res.status}` };
  } catch {
    return { ok: false, reason: "network" };
  }
}
