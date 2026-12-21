# Build log

One entry per day. The brief arrived on the evening of 15 Dec 2026. Times are IST and match the git history.

Hours are taken from the first and last commit of each day, so they show the span of the day's work rather than a timesheet. The entries were drafted with Claude from the git history and my notes (see `RETRO.md`, question 4).

## Day 1: 16 Dec 2026

**Hours worked:** about 6.5 (16:37 to 23:05 by commit times)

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

**Hours worked:** about 2 (15:07 to 16:46 by commit times)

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

**Hours worked:** about 1 (one commit at 09:02, then the first deploy)

**Shipped today:**
- A generated 1200×630 share image for each report, with the yearly saving and the biggest change.
- `ARCHITECTURE.md` with the system diagram, data, abuse limits and trade-offs, and a narrower, accurate rate-limit claim.
- First production deploy on Vercel.

**Learned:** a docs claim has to match what the code does. The first draft of `ARCHITECTURE.md` promised wider rate limits than the code enforces, so I narrowed the claim to what's actually checked.

**Stuck on:** the first deploy went live without its settings. Until the Gemini, Resend and other keys were added in Vercel on 19 Dec, the In words tab and the emails didn't work on the live site.

**Tomorrow:** go-to-market docs, the final design, and the first full test pass.

## Day 4: 19 Dec 2026

**Hours worked:** about 14, with breaks (08:42 to 22:33 by commit times)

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

**Stuck on:** choosing a design. I went through several directions in one evening before settling. I kept Ledger because it came from a real product reference (Ramp) and didn't look AI-made, which the earlier ones did.

**Tomorrow:** re-read the brief and the submission form, and start the write-ups.

## Day 5: 20 Dec 2026

**Hours worked:** about 2 (re-reading the brief and form, then the 14:45 and 15:06 commits)

**Shipped today:**
- Re-read the brief and the submission form. The README needs a demo video link, RETRO has to answer five set questions, and the form lists `DEVLOG.md` among the required files.
- `DEVLOG.md`: decisions, bugs and fixes by day, with the commit for each (14:45).
- `RETRO.md` rewritten around the brief's five questions from my dictated answers (15:06).
- Checked that all 8 production settings are in Vercel.

**Learned:** read the submission form as early as the brief. It asked for a file the brief's list didn't have.

**Stuck on:** my RETRO answers came out short of the 150 words each question needs.

**Tomorrow:** finish the write-ups and customer conversations, record the demo video, and submit.

## Day 6: 21 Dec 2026

**Hours worked:** TODO (Amaresh): add tonight, before the last push.

**Shipped today:**
- Finished `BUILD_LOG.md`, `RETRO.md`, `DEVLOG.md`, `PROMPTS.md` and the README's AI section.
- Customer conversation notes in `CUSTOMER_CONVERSATIONS.md` from my three calls.
- Fixed a bug found while preparing the demo: after a report, going back left "See my savings" stuck on "Working it out…" (`7d3ccde`).
- The demo video, linked from the README.

**Learned:** leaving the write-ups to the end means rebuilding the week from the git history. Writing a few lines each evening would have been faster and more accurate.

**Stuck on:** the stuck button above, which only showed up when I went back to the form during the demo run.

**Submitted:** TODO (Amaresh): the time you submitted the Google Form and pressed Submit on Internshala.
