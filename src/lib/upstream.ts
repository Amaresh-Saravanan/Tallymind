/**
 * Base URLs for the provider and email APIs. Server-side env only, never request input.
 * Defaults are the real endpoints; the overrides exist for local end-to-end tests and self-hosting.
 */
const trim = (u: string) => u.replace(/\/+$/, "");

export const openAiBase = () => trim(process.env.OPENAI_BASE_URL ?? "https://api.openai.com/v1");
export const anthropicBase = () => trim(process.env.ANTHROPIC_BASE_URL ?? "https://api.anthropic.com/v1");
export const geminiBase = () => trim(process.env.GEMINI_BASE_URL ?? "https://generativelanguage.googleapis.com/v1beta");
export const emailApiUrl = () => process.env.EMAIL_API_URL ?? "https://api.resend.com/emails";
