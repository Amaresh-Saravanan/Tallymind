import type { Email } from "./send";

export const money = (n: number) =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: n < 100 ? 2 : 0 }).format(n);

const escapeHtml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function shell(title: string, bodyHtml: string): string {
  return `<div style="font-family:Inter,Arial,sans-serif;max-width:520px;margin:auto;color:#0f172a">
<p style="font-weight:700;color:#0f766e;font-size:18px">Tallymind</p>
<h1 style="font-size:20px">${escapeHtml(title)}</h1>${bodyHtml}
<p style="color:#64748b;font-size:12px">Prices checked against provider pages. Estimates only.</p></div>`;
}

const button = (href: string, label: string) =>
  `<p><a href="${escapeHtml(href)}" style="background:#0f766e;color:#fff;padding:10px 16px;border-radius:6px;text-decoration:none;display:inline-block">${escapeHtml(label)}</a></p>`;

export function reportEmail(to: string, link: string, s: { currentMonthly: number; optimisedMonthly: number; annualSaving: number }): Email {
  const headline = `You could save about ${money(s.annualSaving)} a year`;
  return {
    to,
    subject: `Your Tallymind report: ${headline.toLowerCase()}`,
    html: shell(headline, `<p>Today: ${money(s.currentMonthly)} a month. Optimised: ${money(s.optimisedMonthly)} a month.</p>${button(link, "Open your report")}`),
    text: `${headline}\nToday: ${money(s.currentMonthly)}/month. Optimised: ${money(s.optimisedMonthly)}/month.\nYour report: ${link}`,
  };
}

export function signInEmail(to: string, link: string): Email {
  return {
    to,
    subject: "Your Tallymind sign-in link",
    html: shell("Confirm your email", `<p>This link works once and expires in 15 minutes.</p>${button(link, "Confirm and continue")}<p style="color:#64748b;font-size:12px">If you did not ask for this, ignore this email.</p>`),
    text: `Confirm your email (works once, expires in 15 minutes):\n${link}\n\nIf you did not ask for this, ignore this email.`,
  };
}

export function weeklySummaryEmail(
  to: string,
  link: string,
  s: { provider: string; days: number; currentMonthly: number; optimisedMonthly: number; monthlySaving: number },
): Email {
  const headline = `You could have saved about ${money(s.monthlySaving)} a month`;
  return {
    to,
    subject: `Tallymind weekly summary: ${headline.toLowerCase()}`,
    html: shell(headline, `<p>Based on your last ${s.days} days of ${escapeHtml(s.provider)} usage: ${money(s.currentMonthly)} a month today, ${money(s.optimisedMonthly)} optimised.</p>${button(link, "See the details")}<p style="color:#64748b;font-size:12px">Turn this email off or delete your key any time in your account.</p>`),
    text: `${headline}\nBased on your last ${s.days} days of ${s.provider} usage: ${money(s.currentMonthly)}/month today, ${money(s.optimisedMonthly)}/month optimised.\n${link}`,
  };
}
