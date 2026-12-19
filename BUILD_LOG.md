# Build log

One entry per day. The brief arrived on the evening of 15 Dec 2026. Times are IST and match the git history.

> TODO (Amaresh): fill in **Hours worked** for each day, and read each **Learned** and **Stuck on** line. They are written from what happened in the build; change any of them that don't match how it felt to you. Delete this note.

## Day 1: 16 Dec 2026

**Hours worked:** TODO

**Shipped today:** the whole backend, before any page.
- Next.js 16 app with TypeScript, Tailwind, ESLint, Vitest and Zod (16:37).
- Price catalogue for 18 models from 6 providers, every price traced to a provider page in `PRICING_SOURCES.md`.
- The deterministic cost engine with levers in a fixed order, and tests that the lever savings add up exactly to the total.
- Neon Postgres schema and first migration; AES-256-GCM key encryption, signed session cookie, per-IP rate limits and the daily LLM spend cap.
- API routes for reports, intake, CSV import, leads and report email, one-time sign-in links, read-only usage-key connections with nightly sync, and the logging proxy for OpenAI and Anthropic with an optional routing rule.
- CI workflow, `.env.example`, `TESTS.md`.
- An end-to-end run against a real Postgres with fake providers: 83 of 83 checks passed.
- Model tiers sourced from the Artificial Analysis Intelligence Index instead of model size (`MODEL_TIERS.md`).
- Late evening (23:05): moved the plain-English intake to Gemini.

**Learned:** OpenAI and Anthropic only share usage data with admin-level keys, so a "read-only usage key" has to be an Admin key, and the page has to say so plainly. That's also why CSV upload matters: it is the no-key path.

**Stuck on:** `tsc` failed on Next's generated `LayoutProps` types until `next typegen` ran first, so the typecheck script now runs both.

**Tomorrow:** merge the backend into main and start the pages.

## Day 2: 17 Dec 2026

**Hours worked:** TODO

**Shipped today:** the first version of every page.
- Merged the backend into main (15:07).
- Landing copy (`LANDING_COPY.md`) and the home page with header, footer and theme tokens.
- Estimate page with the Form, In words and Upload tabs.
- Results page with the lever waterfall, per-workload options and lead capture.
- Connect page (email sign-in and admin usage keys), Proxy page (keys, setup snippets, dashboard, routing rule), Account and Privacy pages.
- CI now runs `next build`, so a prerender error fails the build.

**Learned:** with Cache Components on, anything that reads request data has to sit inside a Suspense boundary, or the route can't prerender. The report body now streams inside one.

**Stuck on:** the results route failed to prerender until the report body moved inside Suspense.

**Tomorrow:** share images, the architecture write-up and the first deploy.

## Day 3: 18 Dec 2026

**Hours worked:** TODO

**Shipped today:**
- A generated 1200×630 share image for each report, with the yearly saving and the biggest change.
- `ARCHITECTURE.md` with the system diagram, data, abuse limits and trade-offs, and a narrower, accurate rate-limit claim.
- First production deploy on Vercel.

**Learned:** TODO (Amaresh)

**Stuck on:** TODO (Amaresh)

**Tomorrow:** go-to-market docs, the final design, and the first full test pass.

## Day 4: 19 Dec 2026

**Hours worked:** TODO

**Shipped today:**
- Drafts of `GTM.md`, `UNIT_ECONOMICS.md` and `METRICS.md` (08:42).
- The final design: light and dark themes, a new home page with a live savings slider, and motion (15:56).
- A long design evening (17:31 to 18:53): fit desktop and phone screens, 20 animations, then a switch to the Ledger design, a pass against the Hallmark and Unslop design rules, removing 8 flagged effects, a hero proof row and numbered steps from Awwwards references, a Preymaker-style splash screen, animated dropdowns, a "Your own model" option, and an In words box prefilled from `?q=`.
- Added the Gemini and Resend keys to Vercel, so the In words tab and emails work on the live site.
- A full test of every feature on the live site, desktop and phone. It found 5 bugs, all fixed and merged the same evening (19:32):
  - the home page example's steps didn't add up;
  - the form accepted numbers the API would reject, then showed a raw error;
  - unknown pages showed Next's plain 404;
  - opening a sign-in link used it up, so an email scanner could burn it before I clicked;
  - the Account page had no sign out and no way to delete everything for an email, and report emails had no per-address limit.
- A second, page-by-page test pass with a written plan (`TESTS.md`): every check passed, and it found one small bug (a counter that showed a minus number for one frame).

**Learned:** the unit tests and the end-to-end run were green, and a real click-through still found 5 bugs. Most of them were about how real people and real email clients behave, not about the maths.

**Stuck on:** choosing a design. I went through several directions in one evening before settling. TODO (Amaresh): say in a line what made you keep the final one.

**Tomorrow:** TODO (Amaresh)

## Day 5: 20 Dec 2026

**Hours worked:** TODO

**Shipped today:** TODO

**Learned:** TODO

**Stuck on:** TODO

**Tomorrow:** TODO

## Day 6: 21 Dec 2026

**Hours worked:** TODO

**Shipped today:** TODO

**Learned:** TODO

**Stuck on:** TODO

**Submitted:** TODO
