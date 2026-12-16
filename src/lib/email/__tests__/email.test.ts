import { describe, expect, it } from "vitest";
import { reportEmail, signInEmail, money } from "../templates";
import { sendEmail } from "../send";

describe("emails", () => {
  it("puts the report link and the saving in the report email", () => {
    const e = reportEmail("a@b.co", "https://x.test/r/abc", { currentMonthly: 5000, optimisedMonthly: 2000, annualSaving: 36000 });
    expect(e.text).toContain("https://x.test/r/abc");
    expect(e.subject).toContain("$36,000");
  });
  it("escapes a hostile link instead of injecting markup", () => {
    const e = signInEmail("a@b.co", 'https://x.test/?a="><script>alert(1)</script>');
    expect(e.html).not.toContain("<script>");
  });
  it("formats small and large amounts", () => {
    expect(money(12.5)).toBe("$12.50");
    expect(money(1234.4)).toBe("$1,234");
  });
  it("reports not_configured without a key and surfaces provider failures", async () => {
    delete process.env.RESEND_API_KEY;
    expect(await sendEmail({ to: "a@b.co", subject: "s", html: "h", text: "t" })).toEqual({ ok: false, reason: "not_configured" });
    process.env.RESEND_API_KEY = "k";
    process.env.EMAIL_FROM = "Tallymind <hi@example.test>";
    const bad = (async () => new Response("no", { status: 422 })) as unknown as typeof fetch;
    expect(await sendEmail({ to: "a@b.co", subject: "s", html: "h", text: "t" }, bad)).toEqual({ ok: false, reason: "resend_422" });
    delete process.env.RESEND_API_KEY;
  });
});
