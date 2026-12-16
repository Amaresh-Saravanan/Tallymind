# Tallymind build handoff (state at 2026-12-16 11:40 UTC)

PRD (Claude Doc): https://claude.ai/artifact/VswimVZbqdwYrmxcVTAzuR

## Repo
- github.com/Amaresh-Saravanan/tallymind (GitHub shows "Tallymind"), PRIVATE until submission day, branch main.
- 6 commits pushed on 2026-12-16 (plus this handoff).
- Stack: Next.js 16.5.2 App Router (src/), TypeScript, Tailwind 4, Vitest 4, Zod 4.
- Scripts: npm test | npm run typecheck (runs `next typegen` first; tsc fails on LayoutProps without it) | npm run lint
- Done: src/lib/pricing/catalog.ts (17 models, 6 providers, prices checked 2026-12-16, mirrored in PRICING_SOURCES.md),
  src/lib/engine/{types,assumptions,tiers,calculate,schema}.ts, 5 tests in src/lib/engine/__tests__/.
- BUILD_LOG.md is a blank template for Amaresh to fill in his own words. Do not write it for him.

## Next (17 Dec IST, backend first, per the user)
1. Neon + Drizzle schema (tables in PRD Backend section), DATABASE_URL env.
2. Routes: POST /api/reports, GET /api/reports/[id], POST /api/intake (schema-checked LLM, fallback, 2,000 char cap, per-IP limits, hard daily cap < $5), POST /api/import (OpenAI/Anthropic usage CSV).
3. Sourced model tiers (MODEL_TIERS.md + TIER_OVERRIDES in tiers.ts). Today tiers fall back to size class, so recommendations jump too far (e.g. GPT-6.3 Astra -> Mistral Small 4).
4. Tests to 8+ (5 engine incl. double count = done-ish, 2+ on LLM output validation), .github/workflows/ci.yml (lint, typecheck, test on push to main).
Then 18 Dec: leads + Resend, sign-in links, usage-key connections (AES-256-GCM, admin keys), nightly Vercel Cron sync.
19 Dec: proxy routes (log tokens/cost, no content, routing rule), Estimate + Results pages, first Vercel deploy.
20 Dec: Connect/Proxy/Account pages, share link + OG image, Lighthouse, tech docs. 21 Dec: business docs, his parts, make public, submit.

## Rules from the brief to keep
- Commits on >= 5 distinct days in 15-21 Dec (15 Dec has none; 16 Dec done) -> commit on at least 4 of 17-21 Dec.
- No LLM in cost maths. No secrets in repo/client. Conventional Commits.
- CUSTOMER_CONVERSATIONS.md must be real; only Amaresh can do them.
- Only Amaresh submits the Google Form and makes the repo public.

## PRD summary (full PRD is a Claude Doc in the owner's account)

Product: Tallymind, a free tool that shows a team how much of its LLM API bill it overpays and what to change. Lead source for the fictional Meterline (committed-use LLM capacity, 20% off list).

Features (F1-F6 = brief MVP, F7-F9 = owner's additions):
- F1 Workload input: 6+ providers with flagship/mid/small; several lines; fields: model, requests/month, avg input and output tokens, task type, quality bar, repeated-prefix share, can-wait share; persists across reload.
- F2 Plain-English intake: LLM -> JSON validated by Zod (workloadLineSchema); inferred values marked; user reviews before maths; falls back to the form on failure/timeout; works with AI off; prompts in PROMPTS.md.
- F3 Cost engine: done in src/lib/engine (lever order downgrade -> routing -> caching -> batch/off-peak -> 20% commitment; savings telescope, no double count).
- F4 Results page: headline (today/month, optimised/month, saving/year); per-line change + one-sentence reason; top 3 options; lever chart (waterfall); Meterline call offer > $1,000/month saving; honest "already efficient" + price-drop signup < $50/month.
- F5 Leads: email + optional company/role/spend band in Postgres; Resend email with report link; per-IP rate limits; max input length; hard daily LLM spend cap under $5.
- F6 Share link: unique public URL, email and company stripped, dynamic OG image with the saving, X card tags.
- F7 Usage CSV upload: OpenAI and Anthropic usage exports, grouped by model, fills the form; file not stored.
- F8 Connected usage key: email verified by one-time link; OpenAI Admin key or Anthropic Admin API key (usage APIs need admin keys); AES-256-GCM at rest, never logged or returned, last 4 chars shown; test on save; 30-day pull; nightly Vercel Cron sync; weekly email; one-click delete.
- F9 Proxy: OpenAI- and Anthropic-compatible routes; forwards with the caller's own provider key (never stored); logs model, tokens, latency, cost only (no content); dashboard by day and model; optional routing rule; per-key rate limit.

Pages: / (home), /estimate (tabs: form, describe in words, upload usage), /r/[id] (results, owner vs public view, save-report dialog), /connect, /proxy, /account, privacy page, OG image per report.
Look: light, white background, one teal accent for savings, amber for warnings, Inter with tabular figures, Tailwind + headless primitives, hand-drawn SVG charts (Lighthouse mobile perf >= 85, a11y >= 90, best practices >= 90).

Tables: reports, leads, users, sign_in_links (hashed token, 15 min), usage_connections (encrypted key), usage_daily, proxy_keys (hashed), proxy_requests, rate_limits, llm_spend.
Routes: POST /api/reports, GET /api/reports/[id], POST /api/intake, POST /api/import, POST /api/leads, POST /api/auth/link, GET /api/auth/verify, POST|DELETE /api/connections, GET /api/cron/sync, /api/proxy/openai/v1/..., /api/proxy/anthropic/v1/..., GET /api/proxy/stats, /r/[id]/opengraph-image.

Required root files at submission: README, ARCHITECTURE, BUILD_LOG, RETRO, TESTS, PRICING_SOURCES (done), MODEL_TIERS, PROMPTS, GTM, UNIT_ECONOMICS, CUSTOMER_CONVERSATIONS, LANDING_COPY, METRICS, .github/workflows/ci.yml.
Remove or move this HANDOFF.md before submission if not wanted in the final repo.
