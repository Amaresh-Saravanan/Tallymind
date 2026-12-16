# Pricing sources

Every price the cost engine uses, with the official page it comes from and the date it was checked.
All prices are USD per 1M tokens. The same numbers live in `src/lib/pricing/catalog.ts`.

## OpenAI
Source: https://developers.openai.com/api/docs/pricing (standard tier; Batch API is 50% off every price)
- GPT-6.3 Astra: input $8 / cached input $0.40 / output $40 — checked 2026-12-16
- GPT-6.2 Sol: input $2 / cached input $0.10 / output $10 — checked 2026-12-16
- GPT-6.1 Terra: input $1 / cached input $0.05 / output $5 — checked 2026-12-16
- GPT-6 Luna: input $0.10 / cached input $0.01 / output $0.50 — checked 2026-12-16
- Prompt caching: automatic, no write premium; cached reads at the cached input price above — checked 2026-12-16

## Anthropic
Source: https://platform.claude.com/docs/en/about-claude/pricing (Batch API is 50% off input and output)
- Claude Fable 5.2: input $8 / output $40 — checked 2026-12-16
- Claude Opus 5.5: input $4 / output $20 — checked 2026-12-16
- Claude Sonnet 5.5: input $2 / output $10 — checked 2026-12-16
- Claude Haiku 5.5 (prompts up to 100K tokens): input $0.10 / output $0.50 — checked 2026-12-16
- Prompt caching (5-minute write / read): Fable 5.2 $10 / $0.20, Opus 5.5 $5 / $0.20, Sonnet 5.5 $2.50 / $0.10, Haiku 5.5 $0.125 / $0.01 — checked 2026-12-16

## Google Gemini
Source: https://ai.google.dev/gemini-api/docs/pricing (paid tier; Batch is 50% off)
- Gemini 3.1 Pro (preview, prompts up to 200K tokens): input $2 / output $12 / cached $0.20 — checked 2026-12-16
- Gemini 3.5 Flash: input $1.50 / output $9 / cached $0.15 — checked 2026-12-16
- Gemini 3.1 Flash-Lite (text): input $0.25 / output $1.50 / cached $0.025 — checked 2026-12-16
- Caching is modelled as implicit caching at the context-caching rate, with no hourly storage fee (explicit caches also charge storage per hour).

## Mistral
Source: https://docs.mistral.ai/inference/pricing
- Mistral Large 4: input $0.70 / cached input $0.07 / output $2.10 — checked 2026-12-16
- Mistral Small 4: input $0.15 / output $0.60 (no cached price listed) — checked 2026-12-16
- Ministral 3 (3B): input $0.10 / output $0.10 (no cached price listed) — checked 2026-12-16
- No batch discount figure is shown on the page, so the engine applies none.

## DeepSeek
Source: https://api-docs.deepseek.com/quick_start/pricing/ (peak prices used as list; off-peak is 50% off)
- DeepSeek V4 Pro: input (cache miss) $1.32 / cache hit $0.044 / output $3.96 — checked 2026-12-16
- DeepSeek Flash: input (cache miss) $0.30 / cache hit $0.006 / output $1.20 — checked 2026-12-16
- Off-peak: everything outside 01:00–04:00 and 06:00–10:00 UTC on weekdays. The engine treats requests that can wait as off-peak traffic.

## Groq (open-weight models)
Source: https://console.groq.com/docs/models
- gpt-oss-120b: input $0.33 / output $0.71 — checked 2026-12-16
- gpt-oss-20b: input $0.17 / output $0.36 — checked 2026-12-16
- No caching or batch discount is listed on this page, so the engine applies none. Groq lists its Llama models as "contact sales", so they are not priced here.
