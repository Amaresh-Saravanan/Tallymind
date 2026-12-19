# Tallymind

Tallymind is a free tool that shows engineering teams how much they could save on their LLM API bill: which cheaper models meet their quality bar, which pricing levers (caching, batch, routing) they are missing, and the monthly and yearly total.

> Work in progress for the Credex Web Development Intern assignment (Round 1). Screenshots, demo video, live URL and the Decisions section are added as the build progresses.

## Quick start

```bash
npm install
npm run dev        # http://localhost:3000
npm test           # cost engine tests
npm run typecheck
npm run lint
```

## Where things live

- `src/lib/pricing/catalog.ts`: every model price, each traced to `PRICING_SOURCES.md`
- `src/lib/engine/`: the deterministic cost engine (no LLM involved)
- `MODEL_TIERS.md`: which models count as frontier, strong or efficient, and the benchmark behind each placement
- `src/lib/engine/assumptions.ts`: every number the engine assumes rather than reads from a price page

## Backend

Next.js route handlers, Neon Postgres (Drizzle), Resend for email, Vercel Cron for the nightly sync.

```bash
cp .env.example .env.local   # fill in DATABASE_URL, secrets and keys
npm run db:migrate           # applies drizzle/*.sql to DATABASE_URL
```

| Route | Does |
| --- | --- |
| `POST /api/reports`, `GET /api/reports/[id]` | Run the engine and store a report; read its public view |
| `POST /api/intake` | Plain English to workload lines with Gemini (schema-checked; form fallback on any failure) |
| `POST /api/import` | OpenAI or Anthropic usage CSV to workload lines; file is not stored |
| `POST /api/leads` | Save an email and send the report link |
| `POST /api/auth/link`, `GET` + `POST /api/auth/verify` | One-time sign-in link (15 minutes, single use). Opening the link only shows a confirm button; the POST uses the token, so mail scanners that open links first can't burn it |
| `GET/POST/DELETE /api/connections`, `POST /api/connections/sync` | Read-only usage key: test, encrypt, 30-day pull, delete |
| `GET /api/cron/sync` | Nightly pull and Monday summary email (needs `CRON_SECRET`) |
| `POST /api/proxy/openai/v1/{chat/completions,responses}`, `POST /api/proxy/anthropic/v1/messages` | Logging proxy |
| `GET/POST/PATCH/DELETE /api/proxy/keys`, `GET /api/proxy/stats` | Proxy keys, routing rule, dashboard numbers |

**Proxy use:** point your SDK's base URL at `https://<app>/api/proxy/openai/v1` (OpenAI) or `https://<app>/api/proxy/anthropic` (Anthropic; its SDK adds `/v1/messages` itself), add the header `x-tallymind-key: tm_...`, and keep your own provider key on the request as usual. Only model, token counts, latency and cost are stored. Streamed OpenAI chat calls get `stream_options.include_usage` added so tokens can be counted.

**Known limits:** the Anthropic usage API does not report request counts, so connected Anthropic keys need the request volume entered by the visitor. Provider usage-API field names are implemented from provider docs and have not been run against a live admin key.

## End-to-end run

`scripts/e2e/` checks every route against a real Postgres, with a local stand-in for OpenAI, Anthropic and Resend. It asserts on HTTP responses, on what landed in the database, and on what the fake provider received (provider key forwarded, Tallymind key and cookies not, no prompt or answer text stored).

```bash
npm run db:migrate && npm run build
export OPENAI_BASE_URL=http://127.0.0.1:9100/openai/v1 ANTHROPIC_BASE_URL=http://127.0.0.1:9100/anthropic/v1 \
       GEMINI_BASE_URL=http://127.0.0.1:9100/gemini EMAIL_API_URL=http://127.0.0.1:9100/resend/emails \
       RESEND_API_KEY=t EMAIL_FROM="T <a@b.test>" GEMINI_API_KEY=t
node scripts/e2e/mock-providers.mjs &      # port 9100
npx next start &                           # port 3000
node scripts/e2e/run.mjs                   # expects DATABASE_URL and CRON_SECRET in the environment
```

Run it against a throwaway database: it creates users, reports and leads, and it overwrites the day's `llm_spend` row. On 16 Dec 2026 it passed 83 of 83 against a fresh Neon project.
