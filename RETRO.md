# Retro

Written on 19 Dec 2026, two days before the deadline, after two full test passes on the live site.

> TODO (Amaresh): this is drafted from what happened in the build (the git history, the test passes and my decisions along the way). Read it and change anything that isn't how you see it, then add your own line under each heading. Delete this note.

## What went well

- **Backend first paid off.** The API, security, CSV import, usage sync and proxy were built and tested end to end against a real database on day 1, before any page existed. When the pages came on day 2, they had a working, tested API to call, and none of the bugs found later were in the cost maths.
- **The maths is checkable.** Keeping the LLM out of the engine and applying the levers in a fixed order means every report adds up by hand. In the live tests I checked several reports line by line (for example $600 today, $214 optimised, $4,635 a year) and every one added up.
- **Honest about what's assumed.** Tiers come from a published benchmark with a stated rule, every assumption is listed on the report, guessed fields from the In words tab are marked *Inferred*, and the home page quotes are labelled as samples. Nothing claims more than it knows.
- **Security was designed in, not added later.** Keys are encrypted, tokens and proxy keys are hashed, the proxy never stores prompts or answers, the public report is built from an allow-list, and there's a hard daily cap on AI spend.

## What didn't go well

- **Green tests didn't mean a working product.** 58 unit tests and 83 end-to-end checks were passing, and the first click-through of the live site still found 5 bugs. The worst was that opening a sign-in link used it up, so an email client that opens links to scan them would burn the link before I clicked it. None of my tests behaved like a real inbox.
- **The form and the API disagreed.** The form let you type numbers the API rejects, then showed a raw validation error. Two copies of the same limits drifted apart; now the form checks lines with the API's own schema.
- **Too much design churn late.** On 19 Dec the look changed several times in one evening (screen fixes and animations, then Ledger, then design-rule passes, then Awwwards and Preymaker references), 17 commits between 17:31 and 18:53. The site ended up better, but that time came out of testing and docs.
- **Email only works for me.** The live site still sends from Resend's shared test address, which only delivers to my own inbox. A reviewer who asks for a report email or a sign-in link won't get it until a sending domain is verified. I should have set that up on day 1.
- **The parts that talk to OpenAI and Anthropic have never met a real account.** The usage sync and the proxy are built from the provider docs and tested against a fake server. They are the most likely place for a surprise.
- **Docs came last.** The build log, retro and README were left until the end, so they had to be rebuilt from the git history instead of written as I went.

## What I'd do differently

1. **Set up a real email domain on day 1**, so every email flow can be tested by someone other than me.
2. **Test like a user from the first deploy.** A short written test plan, run on the live site after every merge, on desktop and phone, would have caught all 5 bugs two days earlier.
3. **One source of truth for limits.** Share the schema between form and API from the start instead of copying numbers.
4. **Pick the design direction before building pages**, with two or three references agreed up front, then polish one direction instead of switching.
5. **Talk to users before building.** TODO (Amaresh): say when you held the interviews and whether anything you heard would have changed what got built.
6. **Keep the build log daily**, a few lines each evening.

## What I'd build next

- A verified sending domain, so report and sign-in emails reach anyone.
- One run of the usage sync and the proxy against real OpenAI and Anthropic accounts, and fixes for whatever that shows.
- A scheduled clean-up of old rate-limit and sign-in-link rows.
- A fixed set of In words sentences run against the live model on a schedule, so a model update that changes the output shows up as a failing check.
- Marking the quality bar as *Inferred* whenever the AI picks it without the user saying so (seen once in testing, see `PROMPTS.md`).

## In my own words

> TODO (Amaresh): two or three sentences on what you're proudest of, what was hardest, and what you learned about building with an AI partner. This is the part a reviewer reads most closely, so it should be yours.
