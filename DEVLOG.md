# Dev log

Drafted with Claude from the git history, commit messages and `TESTS.md`.

This is the engineering side of the week: decisions, bugs, fixes and assumptions, with the commit for each. `BUILD_LOG.md` is the day-by-day diary; this file is the technical record behind it.

## CI status

GitHub Actions runs lint, typecheck, tests and `next build` on every push to `main` (`.github/workflows/ci.yml`). The latest commit on `main` is green. Since `5048e23` the build step is part of CI, so a page that fails to prerender also fails CI.

## 16 Dec: backend and engine

**Decisions**
- Next.js with TypeScript, Tailwind, Vitest and Zod (`06dded6`, `f6b4403`). One repo for the web app and the API routes keeps the deploy to a single Vercel project.
- Prices live in one typed catalog, each with its official source and the date checked (`6d08e8c`). Nothing is priced by the LLM.
- The cost engine applies levers in a fixed order: model switch, then routing, then caching, then batch, each on what the step before left. Meterline's commitment discount is shown apart (`de9e144`). Tests check that the lever savings add up to exactly the total, so nothing is counted twice (`fca15f2`).
- Neon Postgres with Drizzle for reports, leads and keys (`e1b7361`).
- Security up front: AES-256-GCM for stored keys, signed session cookie, per-IP rate limits and a hard daily cap on LLM spend (`b7e6197`, hardened in `63c15dc`).
- Model tiers per task come from the Artificial Analysis Intelligence Index rather than opinion (`81c9bd0`).
- Plain-English intake moved to Google Gemini (`9483d3e`).
- Bonus features built in the backend from day one: CSV usage import (`b662aad`), read-only usage-key sync (`6acb85c`) and a logging proxy (`520a2c5`).

**Bugs and fixes**
- `tsc` failed on Next's generated `LayoutProps` types until `next typegen` ran first; the typecheck script now runs both.
- Provider URLs were hard-coded, which blocked an end-to-end run against a test server; they are now overridable (`bbaff96`).

## 17 Dec: the pages

**Decisions**
- Backend merged into `main` after it passed CI (`17e3401`).
- Estimate page with three ways in: form, plain English and CSV upload (`b50d1c9`). Results page with the lever waterfall, top-three options per line and lead capture (`2404d02`).
- Connect, Proxy, Account and Privacy pages (`0be3863`, `fc6526c`, `2e13efe`).

**Bugs and fixes**
- The results route failed to prerender because it read the report outside Suspense; the report body now streams inside Suspense (`b6982b2`).
- That bug passed lint, typecheck and tests, so CI now also runs `next build` (`5048e23`).

## 18 Dec: share image and architecture

- Each report gets a generated Open Graph image with its savings figure (`1a334ba`).
- `ARCHITECTURE.md` with the system diagram, data flow and trade-offs (`f3d28dc`). The rate-limit claim was narrowed to what the code actually does (`55cefd6`).

## 19 Dec: design, live test and fixes

**Decisions**
- Business drafts: GTM, UNIT_ECONOMICS and METRICS (`107da88`).
- Several design directions tried; the site settled on the Ledger design: off-white canvas, hairline cards, one highlighter colour, a live strip of list prices (`824358b`), then a preview branch with more motion merged in (`bb8f81a`).
- The home page's describe box hands its text to the Estimate page through `?q=` (`626e6a9`).

**Bugs found on the live site, and fixes**
- Mail scanners opened sign-in links before people did, and a GET that used up the token left users with "expired". GET now shows a confirm button; POST uses the token and refuses other origins (`0c00b5b`).
- A requests value over 10 billion passed the form and came back as a raw schema error. The form now checks lines with the API's own schema and marks out-of-range fields (`71db4a9`).
- The home page example went $3,040, minus $1,900, minus $310, to $412, with $418 missing. The batch step was added and the bars placed so the steps add up (`a3b96dd`).
- The first animation frame could carry a timestamp a little before `performance.now()`, so the example counter showed "$-156" for one frame. Elapsed time is clamped at zero (`1eaed5a`).
- The Proxy page told users to pass `include_usage` on streamed OpenAI calls, but the proxy adds it already. The copy is fixed (`01f3a3f`).
- Unknown pages and report links get a branded 404 (`ff9025f`). Accounts can sign out and delete everything for an email, and report emails are capped per address (`72fad73`).

**Testing**
- A written page-by-page pass on the live site, desktop and phone: 29 of 30 checks passed, and the one failure (the minus counter) is fixed. Details in `TESTS.md`.

## 20 Dec

- No code changes. Re-read the brief and the submission form: the form lists `DEVLOG.md` among the required files, so this file was added (`51628e1`).
- `RETRO.md` was rewritten around the brief's five questions instead of the earlier went-well and went-badly headings (`f1a19ae`), because the brief scores specific answers to those questions.
- Checked that all 8 production settings are set in Vercel, so the In words tab and report emails work on the live site.

## 21 Dec

- Finished the write-ups (`BUILD_LOG.md`, `RETRO.md`, this file, `PROMPTS.md`, the README's AI section), then the customer conversations and the demo video, and submitted.
- Bug found while preparing the demo: after "See my savings", going back to the Estimate page left the button stuck on "Working it out…" and disabled until another field changed. Next keeps the page alive in the background after navigating to the report, so its loading state survived. The button now resets when the page is hidden or restored from the back/forward cache (`7d3ccde`).

## Assumptions

- Prices are official list prices, checked on the date in `PRICING_SOURCES.md`; no negotiated or regional prices.
- Meterline's committed-capacity discount is a flat 20% off list, shown separately from the changes a team makes itself.
- Routing assumes a fixed share of easy requests per task type can go to a small model; the shares are listed on every report.
- Caching applies only to prefixes long enough for the provider to cache, at the assumed hit rate shown on the report.
- No report stores an email or company on its public link.

## Known gaps

- The Estimate page's running total leaves out a line with an invalid field, so it reads low until the field is fixed.
