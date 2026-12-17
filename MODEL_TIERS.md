# Model tiers

Which models the cost engine will accept for a given quality bar, and why. The code form of this page is `src/lib/engine/tiers.ts`; a test checks that the two agree.

## Source

**Artificial Analysis Intelligence Index v5.0.2**, read from the public leaderboard at https://artificialanalysis.ai/leaderboards/models on **2026-12-16**.

- Method page: https://artificialanalysis.ai/evaluations/artificial-analysis-intelligence-index. A composite of nine evaluations across knowledge work, coding, science and general knowledge: AA-Briefcase v1.1, AutomationBench-AA, Terminal-Bench 4.1, FrontierCode-AA 2.0, AA-Omniscience v1.1, GDP.pdf, HLE-Diamond, CritPt v2 (Hard Subset), Terminal-Bench-Science 0.1.
- Cross-check: the 2026-12-11 write-up (https://artificialanalysis.ai/articles/gpt-6-3-astra-new-number-two-intelligence) gives the same top scores (Claude Fable 5.2 at 65, GPT-6.3 Astra at 64) and the same cost per task as the leaderboard.
- Scores are third-party and run by the same lab on every model. Vendor launch-post benchmark claims are not used.

## Rule

Let `top` be the best published score in our catalog (65, Claude Fable 5.2).

| Tier | Score | Meaning for the engine |
| --- | --- | --- |
| Frontier | within 10 points of `top` (55 or more today) | Allowed when the visitor says "must stay frontier" |
| Strong | within 30 points of `top` (35 to 54 today) | Allowed for "good enough"; the minimum for code and agentic work at any bar |
| Efficient | rated, but more than 30 points below `top` (under 35) | Allowed only for "cheapest that works" on chat, classification, summarisation and RAG |
| Unrated | no published score | **Never recommended.** Still analysed if the visitor runs it today |

The same tier applies to every task type. There is no per-task benchmark behind it: the index is one composite number. The engine's own floor (strong or better for code and agentic work) is unchanged and does the per-task work.

## Placements

All scores are as printed on the page, on 2026-12-16. "Row" is the model name and reasoning-effort setting the score belongs to.

| Catalog model | Leaderboard row | Score | Tier |
| --- | --- | --- | --- |
| Claude Fable 5.2 | Claude Fable 5.2 Max | 65 | Frontier |
| GPT-6.3 Astra | GPT-6.3 Astra Max | 64 | Frontier |
| Claude Opus 5.5 | Claude Opus 5.5 Max | 59 | Frontier |
| GPT-6.2 Sol | GPT-6.2 Sol Max | 57 | Frontier |
| Claude Sonnet 5.5 | Claude Sonnet 5.5 Max | 55 | Frontier (on the cut-off) |
| GPT-6.1 Terra | GPT-6.1 Terra Max | 51 | Strong |
| Claude Haiku 5.5 | Claude Haiku 5.5 Max | 37 | Strong (2 points above the cut-off) |
| GPT-6 Luna | GPT-6 Luna Max | 28 | Efficient |
| Mistral Large 4 | Mistral Large 4 High | 26 | Efficient |
| DeepSeek V4 Pro | DeepSeek V4 Pro 0813 Max | 23 | Efficient |
| Mistral Small 4 | Mistral Small 4 Reasoning | 4 | Efficient |
| gpt-oss-120b on Groq | gpt-oss-120b High | 4 | Efficient |

### Unrated (6 of 18 models)

| Catalog model | Why there is no score |
| --- | --- |
| Gemini 3.1 Pro (preview) | Listed on the leaderboard with no score ("--") |
| Gemini 3.5 Flash | Not on the leaderboard |
| Gemini 3.1 Flash-Lite | Not on the leaderboard. The page lists a different model, "Gemini 3.5 Flash-Lite" (12); it is not used |
| Ministral 3 (3B) | Listed with no score ("--") |
| DeepSeek Flash | No row we can match to the priced model. The page has "DeepSeek V4.1 Flash 1214" (41) and "DeepSeek V4 Flash Vision" (no score); naming a snapshot we did not price would be a guess |
| gpt-oss-20b on Groq | Listed with no score ("--") |

Consequence: today the engine will never recommend any Gemini model, Ministral 3, DeepSeek Flash or gpt-oss-20b, even where one would be cheaper. Google is currently absent from recommendations, not rated low. To fix it, add the model's score to `INDEX_SCORES` once the leaderboard publishes one, and update this page.

## Sensitivity: models near a cut-off

The cut-offs are relative to `top`, so they move if a better model is added. They were a judgement call: the first cut I tried for "strong" (a score of 20) put GPT-6 Luna (28) in the same tier as Haiku 5.5 and recommended Luna for "cheapest" code work moving off Claude Fable 5.2, which is not credible. Within 30 points of `top` puts the cut in the 28 to 37 gap in the data. That was chosen after seeing recommendations, not before.

- **Claude Sonnet 5.5 (55)** sits exactly on the frontier cut. With a cut of 56 or more it becomes Strong; nothing else changes.
- **Claude Haiku 5.5 (37)** is 2 points above the strong cut. If `top` rose to 68 or more, or the strong band were narrowed to 27 points or less, it would become Efficient and would no longer be allowed for code, agentic or "good enough" work.
- GPT-6 Luna (28) and Mistral Large 4 (26) are the nearest below the strong cut. Widening it to 37 points or more would make both Strong.

## Caveats

- **The index measures hard problems.** It separates strong from weak models well, but it says little about easy jobs such as tagging or short summaries, where a model scoring 4 may do fine. For those tasks the bar is conservative: the tool may under-state savings, not over-state them. It cannot show that a cheaper model is good enough for a specific prompt.
- **Scores are for the maximum or high reasoning setting.** Running a model at its default setting may score lower and costs fewer tokens. The engine prices tokens as the visitor enters them and does not model reasoning tokens.
- **Variant mismatches.** Mistral Small 4's score is for its "Reasoning" variant; the price in `PRICING_SOURCES.md` is for Mistral Small 4 generally. DeepSeek V4 Pro's score is for snapshot "0813". Mistral Large 4's is for the "High" setting. gpt-oss-120b's score is for the open-weight model, not for Groq's hosting of it.
- **No per-task source** exists in this file, so the PRD's "tier per task type" is met with one shared tier per model and the engine's code and agentic floor.
- **Re-check before relying on it.** Leaderboards change weekly. Re-read the page, update `INDEX_SCORES` and `INDEX_CHECKED` in `tiers.ts`, and update this table.
