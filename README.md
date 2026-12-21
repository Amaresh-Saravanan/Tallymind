# Tallymind

Tallymind shows an engineering team how much of its LLM API bill it is overpaying, and what to change. You describe your workloads (or upload a usage export, or connect a read-only usage key), and it tells you which cheaper models still meet your quality bar, which pricing levers you are missing (routing, prompt caching, batch), and what that adds up to per month and per year.

**Live:** https://tallymind.vercel.app

**Demo video:** TODO (Amaresh): paste the video link here.

Built for the Credex Web Development Internship, Round 1. Meterline, the company whose 20% committed-capacity discount appears in every report, is fictional.

| Home | Estimate |
| --- | --- |
| ![Home page with the quick estimate](docs/screenshots/home.jpg) | ![Estimate form with inferred fields marked](docs/screenshots/estimate.jpg) |
| **Report** | **Proxy** |
| ![Report with the lever waterfall](docs/screenshots/report.jpg) | ![Proxy setup page](docs/screenshots/proxy.jpg) |

## What it does

1. **Estimate** your bill three ways:
   - **Form:** one line per workload (model, requests a month, average input and output tokens, task type, quality bar, repeated-prefix share, share that can wait). Saved in the browser, so a reload keeps it.
   - **In words:** type a sentence like "about 40k support chats a month on GPT-6.3 Astra". Gemini turns it into form lines, marks every guessed field as *Inferred*, and you check them before any maths runs. If the AI step fails, times out or is switched off, the form still works.
   - **Upload:** drop the usage CSV from the OpenAI or Anthropic console. It is read once in memory, grouped by model and scaled to a month, then thrown away.
2. **Get a report** with its own link (`/r/<id>`): today's spend, optimised spend, the yearly saving, a waterfall that shows where the saving comes from, one recommendation per workload with a one-line reason, the top three model options, and every assumption behind the numbers. Share it on X or LinkedIn with a generated preview image. The public link never shows an email or company.
3. **Keep it current** (optional, after an email sign-in link):
   - **Connect** an OpenAI Admin key or Anthropic Admin API key. Tallymind encrypts it, pulls 30 days of usage, then syncs every night.
   - **Proxy** your app through Tallymind with your own provider key to see the real cost of every request. Only model, tokens, latency and cost are logged, never prompts or answers. One optional rule can route short requests to a cheaper model from the same provider.
   - **Account** lists everything stored for your email, with sign out and a delete-everything button.

## How the numbers are worked out

No LLM touches the maths. `src/lib/engine/` is plain TypeScript that prices each workload from `src/lib/pricing/catalog.ts` (18 models from 6 providers, each price traced to a provider page in `PRICING_SOURCES.md`) and applies the levers in a fixed order:

1. **Model switch** to the cheapest model whose tier meets your quality bar for that task (tiers come from a published benchmark, see `MODEL_TIERS.md`)
2. **Routing** the easy share of requests to a cheaper model
3. **Prompt caching** on the repeated prefix, for traffic that stays on the recommended model
4. **Batch or off-peak** pricing on the share that can wait
5. **Meterline commitment**, 20% off what is left, shown apart from the rest

Each lever is measured on what the previous one left, so the steps add up exactly to the total and nothing is counted twice. Every assumed number (cache hit rate, routable share per task, the 20% discount) lives in `src/lib/engine/assumptions.ts` and is shown on the report.

## Architecture

One Next.js 16 app on Vercel serves the pages, API routes, share images and the proxy. Neon Postgres (Drizzle) stores reports, leads, users, encrypted usage keys, usage totals, proxy keys and logs. Resend sends report and sign-in emails. Gemini runs the plain-words intake. Vercel Cron runs the nightly usage sync. See `ARCHITECTURE.md` for the diagram, tables and security notes.

| Route | Does |
| --- | --- |
| `POST /api/reports`, `GET /api/reports/[id]` | Run the engine and store a report; read its public view |
| `POST /api/intake` | Plain words to workload lines with Gemini (schema-checked; form fallback on any failure) |
| `POST /api/import` | OpenAI or Anthropic usage CSV to workload lines; the file is not stored |
| `POST /api/leads` | Save an email and send the report link (3 per address per hour) |
| `POST /api/auth/link`, `GET` + `POST /api/auth/verify` | One-time sign-in link (15 minutes, single use). Opening the link only shows a confirm button; the POST uses the token, so mail scanners that open links first can't burn it |
| `POST /api/auth/signout`, `GET` + `DELETE /api/account` | Sign out; see or delete everything stored for the signed-in email |
| `GET/POST/DELETE /api/connections`, `POST /api/connections/sync` | Read-only usage key: test, encrypt, 30-day pull, delete |
| `GET /api/cron/sync` | Nightly pull and Monday summary email (needs `CRON_SECRET`) |
| `POST /api/proxy/openai/v1/{chat/completions,responses}`, `POST /api/proxy/anthropic/v1/messages` | Logging proxy |
| `GET/POST/PATCH/DELETE /api/proxy/keys`, `GET /api/proxy/stats` | Proxy keys, routing rule, dashboard numbers |

**Proxy use:** point your SDK's base URL at `https://<app>/api/proxy/openai/v1` (OpenAI) or `https://<app>/api/proxy/anthropic` (Anthropic; its SDK adds `/v1/messages` itself), add the header `x-tallymind-key: tm_...`, and keep your own provider key on the request as usual. Streamed OpenAI chat calls get `stream_options.include_usage` added by the proxy so tokens can be counted.

## Decisions

1. **Deterministic engine, AI only for intake.** The saving is the whole product, so it has to be explainable and testable. An LLM only turns a sentence into form fields, and the visitor checks those fields before anything is calculated.
2. **Tiers from a published benchmark, not from model size.** "Small model" is not a quality claim. Tiers come from the Artificial Analysis Intelligence Index with a stated rule (frontier within 10 points of the best, strong within 30). Models with no published score are never recommended.
3. **Levers in a fixed order.** Measuring each lever on what the previous one left makes the waterfall add up exactly, which is easy to check by hand and hard to fudge.
4. **Gemini for the intake.** It has a free tier, answers in JSON mode, and keeps OpenAI and Anthropic only where a visitor's own usage is read. The daily spend cap still reserves the worst case at a paid Gemini price, so a cap is always enforced.
5. **Backend first.** The API, security, CSV import, usage sync and proxy were built and tested end to end against a real database before any page existed.
6. **Admin keys for usage sync, with CSV upload as the no-key path.** OpenAI and Anthropic only expose usage to admin-level keys. The Connect page says so plainly rather than asking for a normal key that would fail.
7. **Same-provider routing only.** The proxy forwards the caller's own key, which can't call another provider, so cross-provider routes are refused instead of faked.
8. **One deploy, not a separate proxy service.** Simpler for a week. The proxy is the first piece to move out if traffic grows.
9. **Hand-drawn SVG charts, no chart library.** Keeps the JavaScript small on phones.
10. **Sign-in links need a button press.** Opening a link only shows a confirm button and the token is used by the POST, so an email scanner that opens links first can't use it up.

## Run it locally

```bash
npm install
cp .env.example .env.local   # fill in DATABASE_URL, secrets and keys (see the comments in the file)
npm run db:migrate           # applies drizzle/*.sql to DATABASE_URL
npm run dev                  # http://localhost:3000
```

Without `GEMINI_API_KEY` the In words tab is off and the form still works. Without `RESEND_API_KEY` no email is sent and leads are still saved.

```bash
npm test             # unit tests (Vitest)
npm run typecheck
npm run lint
npm run build
```

CI (`.github/workflows/ci.yml`) runs install, lint, typecheck, tests and build on every push to `main` and on pull requests.

## Tests

- **Unit tests:** 58 tests on the engine, tiers, intake validation, CSV import, usage parsing, proxy cost maths and routing, encryption, sessions, rate limits and the spend cap. See `TESTS.md`.
- **End-to-end run:** `scripts/e2e/run.mjs` checks every route against a real Postgres, with a local stand-in for OpenAI, Anthropic, Gemini and Resend. It asserts on HTTP responses, on what landed in the database, and on what the fake provider received (provider key forwarded, Tallymind key and cookies not, no prompt or answer text stored). It passed 83 of 83 on 16 Dec 2026 against a fresh Neon project; it has since gained checks for the sign-in confirm step, sign out and delete-everything.
- **Manual test plan:** every page and flow on the live site, desktop and phone, with results. See `TESTS.md`.

<details>
<summary>Running the end-to-end checks</summary>

```bash
npm run db:migrate && npm run build
export OPENAI_BASE_URL=http://127.0.0.1:9100/openai/v1 ANTHROPIC_BASE_URL=http://127.0.0.1:9100/anthropic/v1 \
       GEMINI_BASE_URL=http://127.0.0.1:9100/gemini EMAIL_API_URL=http://127.0.0.1:9100/resend/emails \
       RESEND_API_KEY=t EMAIL_FROM="T <a@b.test>" GEMINI_API_KEY=t
node scripts/e2e/mock-providers.mjs &      # port 9100
npx next start &                           # port 3000
node scripts/e2e/run.mjs                   # expects DATABASE_URL and CRON_SECRET in the environment
```

Run it against a throwaway database: it creates users, reports and leads, and it overwrites the day's `llm_spend` row.
</details>

## Known limits

- **Email only reaches the owner's inbox for now.** The live site sends from Resend's shared test address, which only delivers to the Resend account owner. Report emails and sign-in links to anyone else need a verified sending domain.
- **Provider usage APIs and the proxy have not run against live provider accounts.** They are built from the provider docs and tested with a fake provider server, not with a real Admin key or real traffic.
- **The Anthropic usage API does not report request counts**, so a connected Anthropic key needs the request volume entered by hand.
- **Rate-limit and sign-in-link rows are never cleaned up.** Fine at this size; a scheduled delete would be the next step.
- **Report links that don't exist** show the not-found page but answer with HTTP 200, because the report streams inside a Suspense boundary.

## Documents

| File | What's in it |
| --- | --- |
| `ARCHITECTURE.md` | System diagram, data, abuse limits, trade-offs |
| `PRICING_SOURCES.md` | Every price and the page it came from |
| `MODEL_TIERS.md` | Benchmark scores and how tiers are set |
| `PROMPTS.md` | The intake prompt, settings and how its output is checked |
| `TESTS.md` | Unit tests, end-to-end checks and the manual test plan with results |
| `BUILD_LOG.md` | What I built each day |
| `RETRO.md` | What went well, what didn't, what I'd change |
| `GTM.md`, `UNIT_ECONOMICS.md`, `METRICS.md` | Go-to-market, unit economics and metrics |
| `LANDING_COPY.md` | Home page copy |
| `CUSTOMER_CONVERSATIONS.md` | Notes from user interviews |

## How I used AI

I built Tallymind with Claude as a coding partner, and the git history shows it: commits are authored by Claude, with the model named in each commit's co-author line.

- **What Claude did:** wrote most of the code and tests, drafted the planning docs, ran the end-to-end checks and the live test passes, and fixed the bugs those passes found.
- **What I did:** picked the product and scope (backend first, CSV upload, read-only usage key, logging proxy), chose Gemini for the intake, chose and iterated the design direction and the references it draws on, picked which animations and effects stayed, set up the Neon, Vercel, Gemini and Resend accounts and keys, reviewed what was built, decided what got merged, and ran the customer interviews myself.

- **Where I disagreed:** the design. Claude's first designs and its app icon looked AI-generated, so I turned them down and sent it to real design sites for references; the site uses the Ledger design, based on Ramp's, as a result. I also scrapped a 3D landing page I had started in Blender because it made the page slow. More in `RETRO.md`, question 4.

The product's own use of AI is limited to the In words intake, described in `PROMPTS.md`.
