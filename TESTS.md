# Tests

Run with `npm test` (Vitest). All cost maths, rate-limit windows, encryption, CSV parsing, LLM-output validation and proxy cost live in plain modules and are tested without a database or network. Provider calls are tested with an injected `fetch`.

Beyond the unit tests, `scripts/e2e/run.mjs` runs 83 checks against the running app and a real Neon database (see README, End-to-end run).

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
