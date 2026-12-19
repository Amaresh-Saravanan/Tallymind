# Tests

Run with `npm test` (Vitest). All cost maths, rate-limit windows, encryption, CSV parsing, LLM-output validation and proxy cost live in plain modules and are tested without a database or network. Provider calls are tested with an injected `fetch`.

Beyond the unit tests, `scripts/e2e/run.mjs` runs end-to-end checks against the running app and a real Neon database (see README, End-to-end run). It passed 83 of 83 on 16 Dec; checks for the sign-in confirm step, sign out and delete-everything were added on 19 Dec.

What the unit tests do **not** cover: the Drizzle queries inside route handlers (covered by the e2e run) and the live provider APIs, which neither suite calls: the e2e run uses a fake provider server, so real OpenAI and Anthropic usage-API and proxy behaviour is still unverified.

### lib/email/__tests__/email.test.ts
- emails puts the report link and the saving in the report email
- emails escapes a hostile link instead of injecting markup
- emails formats small and large amounts
- emails reports not_configured without a key and surfaces provider failures

### lib/engine/__tests__/calculate.test.ts
- monthlyCost prices a line at list price from the catalog
- analyseLine lever savings add up exactly to the total saving (no double counting)
- analyseLine never recommends a model that ends up costing more than staying put
- analyseLine keeps a frontier-tier model when the user must stay frontier
- analyseWorkload adds up several lines and puts big savings in the high band

### lib/intake/__tests__/intake.test.ts
- LLM intake output validation accepts a valid reply wrapped in a code fence and assigns ids
- LLM intake output validation rejects a model id that is not in the price catalog
- LLM intake output validation rejects out-of-range numbers, bad enums, and unknown inferred names
- LLM intake output validation rejects prose, broken JSON, and an empty line list
- LLM intake output validation falls back with a typed outcome when the provider fails or times out
- LLM intake output validation is off when no key is set, and picks a provider from the key that is
- LLM intake output validation keeps the real prompt within the size the spend reservation assumes

### lib/proxy/__tests__/proxy.test.ts
- proxy cost maths prices plain tokens exactly from the catalog (GPT-6 Luna: $0.10 in, $0.50 out per M)
- proxy cost maths bills cache reads and writes at their own rates (Haiku 5.5: 0.01 read, 0.125 write)
- proxy cost maths returns null, not zero, for a model outside the catalog
- proxy cost maths never lets reported cache tokens exceed total input
- usage extraction reads OpenAI chat and Responses shapes, with cached tokens
- usage extraction adds Anthropic cache reads and writes into total input
- usage extraction reads a complete response body
- usage extraction follows an Anthropic stream split at arbitrary chunk boundaries
- usage extraction takes the final OpenAI chunk's usage and marks a stream without usage as incomplete
- routing rule is off by default and when disabled
- routing rule routes short requests to the target and records where they came from
- routing rule keeps long requests, same-model requests, and unknown models where they are
- routing rule never moves traffic to another provider, whose key the caller did not send
- routing rule validates the stored rule and estimates size from the request text

### lib/security/__tests__/security.test.ts
- AES-256-GCM key encryption round-trips and uses a fresh IV each time
- AES-256-GCM key encryption rejects tampering and the wrong master key
- AES-256-GCM key encryption refuses a malformed master key
- AES-256-GCM key encryption hashes deterministically
- session cookie accepts a fresh signed token and rejects forged or expired ones
- rate limiting allows the limit, blocks the next call, and resets in the next window
- rate limiting aligns windows and reads the forwarded IP
- daily LLM spend cap worst case for a maximum-length request is a fraction of a cent
- daily LLM spend cap stops reserving once the cap would be exceeded and never goes over it

### lib/usage/__tests__/providers.test.ts
- provider usage parsing reads OpenAI daily buckets grouped by model
- provider usage parsing sums Anthropic uncached, cache-read and cache-write input and leaves requests unknown
- fetchUsage follows pagination and sends the key only in the provider's auth header
- fetchUsage raises KeyRejectedError on 401 and 403, and a plain error on other failures
- fetchUsage flags a non-admin Anthropic key before any network call

### lib/usage/__tests__/usage.test.ts
- usage CSV import parses quoted fields, escaped quotes, CRLF and BOM
- usage CSV import reads an OpenAI-style export, groups by model and measures real averages
- usage CSV import adds Anthropic cache reads and writes into total input
- usage CSV import rejects unknown formats and bad values with a clear message
- usage CSV import never builds a line for a model without a request count
- usage CSV import matches dated model names to the longest catalog id

## Manual test plan and results (live site, 19 Dec 2026)

Run on https://tallymind.vercel.app after the fixes merged (commit `72fad73`), in a desktop browser at 1440 px wide and a phone-width browser at 500 px. Each check was done by hand, and every report's numbers were added up by hand. An earlier pass the same afternoon found 5 bugs, which are fixed (see `BUILD_LOG.md`, Day 4).

**Result: 29 of 30 checks pass.** The one failure is cosmetic and its fix is on a branch.

| # | Page | Check | Result |
| --- | --- | --- | --- |
| 1 | Home | Splash plays once, then hands off to the page | Pass |
| 2 | Home | Quick estimate slider: 40,000 requests gives $1,600 → $14.35 a month, $19,028 a year; 100,000 gives $4,000 → $35.87, $47,570 a year (checked by hand) | Pass |
| 3 | Home | Example report adds up: $3,040 − $1,900 − $310 − $418 = $412 a month, $31,536 a year | Pass |
| 4 | Home | Dark mode switches on and off | Pass |
| 5 | Home | FAQ items open | Pass |
| 6 | Home | Counters never show a negative number while animating | **Fail**: the example counter showed "$-156" for one frame. Fixed on branch `claude/retest-fixes` |
| 7 | Estimate | Form with two lines and a custom model gives a report | Pass |
| 8 | Estimate | A reload keeps the form ("Restored your last entry") | Pass |
| 9 | Estimate | An out-of-range value (5,000,000 input tokens) is highlighted and See my savings is disabled with "Fix the highlighted fields first" | Pass |
| 10 | Estimate | In words: a sentence becomes form lines with guessed fields tagged *Inferred*, then a report | Pass |
| 11 | Estimate | Upload a valid OpenAI usage CSV: shows dates, 165,000 requests and token totals; Use these numbers fills two lines | Pass |
| 12 | Estimate | Upload a CSV with the wrong columns: clear error naming the columns it found | Pass |
| 13 | Report | Numbers add up by hand on two reports ($600 → $214, $4,635 a year; $323 → $23.55, $3,591 a year, commitment 20% of what's left) | Pass |
| 14 | Report | Top options and lever details open for each workload | Pass |
| 15 | Report | Email me this report shows "Sent" and the email arrives in the inbox | Pass |
| 16 | Report | Copy link, Share on X and Share on LinkedIn links; preview image is 1200×630 | Pass |
| 17 | Report | Assumptions section opens | Pass |
| 18 | Connect | Sign-in link email arrives; opening the link shows a Sign me in button; a link opened first by a fetcher (like a mail scanner) still works when clicked | Pass |
| 19 | Connect | A fake admin key is refused with "The provider rejected that key" | Pass |
| 20 | Proxy | Create key shows it once; empty dashboard text shows; Revoke asks to confirm, then the key is gone | Pass |
| 21 | Proxy | Routing rule saves | Pass |
| 22 | Account | Shows usage keys, proxy keys, the signed-in email and saved report-email count, with Sign out and Delete everything | Pass |
| 23 | Account | Sign out ends the session | Pass |
| 24 | Privacy | Page loads with the full what-we-store table | Pass |
| 25 | Errors | An unknown page shows the branded 404 with HTTP 404 | Pass |
| 26 | Errors | A report id that doesn't exist shows the branded not-found page (HTTP status is 200, see README known limits) | Pass |
| 27 | API | Cron without its secret: 401. Intake by GET: 405. Connections signed out: 401 | Pass |
| 28 | Phone | Home: layout fits, menu opens with all six links, a menu link opens its page | Pass |
| 29 | Phone | Estimate: fields stack, the sticky bar shows the total and the error message | Pass |
| 30 | Phone | Report: cards stack, waterfall and lever details are readable | Pass |

**Not tested on the live site, and why:**
- Delete everything for an email: it would wipe real data. It is covered by the end-to-end run.
- A real request through the proxy and a real Admin-key sync: they need a paid provider account. Both are covered by unit tests and the end-to-end run against a fake provider only.

**Small things noticed, not bugs:**
- The Estimate page's running total leaves out a line that has an invalid field, so it reads low until the field is fixed.
- In a report's top options, "Monthly cost" is the cost after routing, caching and batch for that model, not its list price. The column name could say so.
- Steps that save nothing show as "−$0.00".
- The `?tab=` in the address doesn't change when you switch tabs.
- The Proxy page told users to pass `include_usage` on streamed OpenAI calls, but the proxy already adds it. The wording is fixed on branch `claude/retest-fixes`.
