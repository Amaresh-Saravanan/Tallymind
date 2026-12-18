# Architecture

Tallymind is one Next.js 16 app on Vercel. It serves the pages, the API routes, the share images and the LLM proxy from a single deploy, with Neon Postgres for storage, Resend for email, Gemini for the plain-words intake and Vercel Cron for the nightly usage sync.

```mermaid
flowchart LR
  V[Visitor browser] -->|pages, fetch| N[Next.js on Vercel]
  N --> E[Cost engine<br/>plain TypeScript]
  N --> DB[(Neon Postgres)]
  N -->|intake only, capped| G[Gemini API]
  N -->|report links, sign-in links| R[Resend]
  C[Vercel Cron 03:00 UTC] -->|/api/cron/sync| N
  N -->|Admin key, read usage| U[OpenAI / Anthropic usage APIs]
  A[Customer app] -->|x-tallymind-key + own provider key| P[/api/proxy/.../]
  P -->|forwarded request| L[OpenAI / Anthropic APIs]
  P -->|tokens, cost, latency| DB
```

## Pieces

| Piece | Where | What it does |
|---|---|---|
| Pages | `src/app/` | Home, Estimate (form, words, upload tabs), Results `/r/[id]`, Connect, Proxy, Account, Privacy |
| Cost engine | `src/lib/engine/` | Deterministic maths. Levers in a fixed order (model switch, routing, caching, batch or off-peak, then the 20% Meterline commitment shown apart), each measured on what the previous ones left, so savings add up exactly |
| Price catalogue | `src/lib/pricing/catalog.ts` | 18 models from 6 providers, each with its source page and check date (see PRICING_SOURCES.md) |
| Intake | `src/lib/intake/` | Turns a sentence into workload lines with Gemini, validated by a Zod schema; every guessed field is marked inferred; any failure falls back to the form |
| Usage import | `src/lib/usage/csv.ts` | Reads an OpenAI or Anthropic usage CSV in memory and throws it away |
| Usage sync | `src/lib/usage/sync.ts`, `/api/cron/sync` | Pulls 30 days of usage with an encrypted Admin key, then nightly |
| Proxy | `src/lib/proxy/`, `/api/proxy/{openai,anthropic}/v1/*` | Forwards calls with the caller's own provider key, logs model, tokens, cost and latency, never prompts or answers; one optional same-provider routing rule |
| Share image | `src/app/r/[id]/opengraph-image.tsx` | 1200×630 image with the yearly saving and the biggest change |
| Security | `src/lib/security/` | AES-256-GCM for stored keys, hashed proxy keys and sign-in tokens, HMAC session cookie, per-IP rate limits in Postgres, daily LLM spend cap |

## Data

Tables: `reports`, `leads`, `users`, `sign_in_links`, `usage_connections`, `usage_daily`, `proxy_keys`, `proxy_requests`, `rate_limits`, `llm_spend`.

- A report's public view is built from an allow-list (`src/lib/reports/public.ts`), so email and company, which live only in `leads`, can never leak onto a shared link.
- Usage keys are stored encrypted with `KEY_ENCRYPTION_SECRET` and only their last 4 characters are ever returned.
- Proxy keys and sign-in tokens are stored as SHA-256 hashes; the raw proxy key is shown once.

## Abuse limits

- Every endpoint that writes data, sends email or calls a provider has a per-IP rate limit and a maximum body size.
- The intake reserves its worst-case cost before calling Gemini and refuses once the day's reservations reach $4, under the brief's $5 a day ceiling.
- No secret is ever sent to the browser; all provider and email keys stay in server environment variables.

## Decisions and trade-offs

1. **One deploy, not a separate proxy service.** Simpler for a week's scope; the proxy is the first piece to move out if traffic grows.
2. **Deterministic engine, AI only for intake.** The saving figure must be explainable and testable, so no LLM touches the maths.
3. **Same-provider routing only.** The proxy forwards the caller's key, which can't call another provider, so cross-provider routes are refused rather than faked.
4. **Admin keys for usage sync.** OpenAI and Anthropic only expose usage to Admin keys; the Connect page says so plainly and offers CSV upload as the no-key path.
5. **Hand-drawn SVG charts, no chart library.** Keeps the JavaScript small for the mobile Lighthouse targets.
