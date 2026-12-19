# Unit economics

<!-- Draft written by Claude for Amaresh to review and edit before submission. Figures marked "assumption" are not measured. -->

## How money is made

Tallymind is free. It earns nothing directly. Its job is to find companies whose LLM spend is large enough for Meterline's committed-capacity discount (assumed at 20%, as the brief says) and to send them to a call. Meterline earns a margin on the committed spend it sells.

## Cost to serve one report

| Item | Cost per report | Basis |
|---|---|---|
| Cost engine | about $0 | Plain TypeScript in a serverless function; no LLM call |
| Plain-words intake (only when used) | about $0.001 typical, at most $0.003 | Gemini 3.1 Flash-Lite at $0.25 per million input tokens and $1.50 per million output; prompt of about 1,200 tokens plus the visitor's text, output capped at 1,500 tokens |
| Database and email | about $0 at launch volume | Free tiers of Neon and Resend; a report is one small row |
| Hosting | about $0 at launch volume | Vercel |

The intake is the only part with a real per-use cost, and it has a hard ceiling: the app reserves the worst-case cost before every call and stops at $4 a day, under the brief's $5 limit. At the worst case that still allows about 1,400 intakes a day; past the cap the form keeps working.

So the marginal cost of a report is a fraction of a cent, and the cost of the free tool is mostly the builder's time.

## Value of a lead (assumptions)

- A report qualifies for Meterline when the monthly saving is over $1,000, which needs a current bill of several thousand dollars a month.
- Assume a qualified company has $5,000 a month of LLM spend left after the optimisations Tallymind suggests.
- Meterline's commitment takes 20% off for the buyer. Assume Meterline keeps 5% of committed spend as its margin: $250 a month, $3,000 a year per customer.
- Assume 1 in 20 qualified reports books a call and 1 in 4 calls signs: 1 customer per 80 qualified reports.

On those assumptions, 80 qualified reports are worth about $3,000 a year in margin, or about $37 each. If 1 in 10 reports qualifies, any report is worth about $3.75, against a serving cost under a cent.

## What would break this

- **Too few large bills.** If almost no visitors qualify, the funnel produces goodwill but no revenue. METRICS.md tracks the share of reports over the $1,000 line for this reason.
- **Intake abuse.** A script hammering the words tab could use the daily AI budget; rate limits per visitor and the daily cap keep the cost bounded, and the form still works.
- **Proxy traffic.** The proxy forwards whole API calls, so its hosting cost grows with customer traffic, not reports. It is free to use now; at scale it would need its own pricing or a limit per key.

## Next numbers to measure

Real share of qualified reports, call booking rate and close rate replace the assumptions above as soon as there is traffic.
