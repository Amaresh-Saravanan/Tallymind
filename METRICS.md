# Metrics

<!-- Draft written by Claude for Amaresh to review and edit before submission. -->

## North Star

**Qualified reports shared or saved per week**: reports with a monthly saving over $1,000 that the visitor either shares (copies the link or uses a share button) or saves by email.

It counts the moment Tallymind has done its job for both sides: the visitor found a saving big enough to act on, and cared enough to keep or pass it on. It moves only if the estimate is trusted and the people arriving have real bills.

## Three inputs

1. **Reports created per week.** Reach and ease of the estimate flow. Watch where visitors drop between opening Estimate and pressing See my savings, per tab (form, words, upload).
2. **Share of reports that qualify (saving over $1,000 a month).** Whether we reach companies with real bills, not hobby projects. This is the lever GTM aims at.
3. **Share of reports shared or saved.** Whether the report is convincing. Low numbers here point at the results page: unclear numbers, weak reasons, or missing trust signals.

## First instrumentation

- Server-side counts from the database we already have: reports created per day, saving band per report, leads saved per day and from which call to action.
- A small events table written by the API: `estimate_started` (with tab), `intake_used`, `intake_fallback`, `upload_used`, `report_created`, `report_shared` (copy, X or LinkedIn), `report_saved`, `meterline_call_requested`.
- No third-party trackers and no personal data in events; each event holds the report id, a timestamp and a coarse source (referrer domain).
- One weekly query that prints the North Star and the three inputs, kept in the repo.

## The number that would change direction

**If fewer than 1 in 20 reports qualifies after the first 500 reports**, the audience is wrong for Meterline. That would move effort from community launches toward direct outreach to companies already spending heavily (for example through the Connect and proxy features), or change the product to serve smaller teams on its own terms.
