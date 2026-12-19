# Go-to-market

<!-- Draft written by Claude for Amaresh to review and edit before submission. -->

## Who it is for

The first user is the engineer or engineering lead at a small software company (roughly 5 to 50 people) whose LLM API bill has grown from a rounding error to a line the founder asks about. They ship one or two AI features, usually on a single frontier model chosen during the prototype, and nobody has looked at the bill since. They do not want a platform. They want to know, in five minutes, whether they are overpaying and what to change first.

The buyer for Meterline is the same company once the bill passes about $1,000 a month, the point where a committed-capacity discount is worth a conversation.

## The promise

"See in two minutes which cheaper models meet your quality bar and which pricing levers you're missing." Every number comes from an official price page with its check date, and the maths is plain code, so the report can be trusted and shared inside the company.

## Why they share it

Each report has its own link with no email or company on it, and a preview image that shows the yearly saving. An engineer who finds a saving forwards the link to their manager; that manager is the next visitor. The share link is the main growth loop, not ads.

## First 100 users

1. **Communities where the bill is already a topic.** Posts that lead with a real teardown ("we moved ticket tagging from a frontier model to a small one and batch it"), with the report link, in places like r/LocalLLaMA, r/SaaS, Indie Hackers and Hacker News (Show HN). The tool is the proof, not the pitch.
2. **Founders and engineers I can reach directly.** The three people I spoke to for CUSTOMER_CONVERSATIONS.md, then the people they name. Each gets a report run on their own numbers.
3. **Content that answers a search.** One page per common switch ("GPT flagship to small model for classification: what it costs"), generated from the same engine and price catalogue, so each page stays current when prices change.
4. **Provider price changes as news.** When a provider cuts prices, a short post with the new numbers and a link to re-run your report.

## Funnel

Visit → estimate started → report created → report shared or saved by email → (over $1,000 a month saving) call with Meterline.

The free tool never asks for an email before showing results. Email is optional and offered at three points: save this report, price-drop alerts, and the Meterline call for large savings.

## What we will not do

No paid ads before the share loop is proven. No gated report. No claim of savings the visitor cannot trace to a price page.

## Risks

- **Trust in Admin keys.** OpenAI and Anthropic only expose usage to Admin keys, so few visitors will connect one. CSV upload is the realistic path, and the Connect page says so plainly.
- **Prices move.** A stale catalogue would make every report wrong. The check date is on every report, and refreshing prices is a weekly job.
- **Meterline's offer is fictional here.** The tool must stay useful on its own, so the "already efficient" result is an honest outcome, not a failure.
