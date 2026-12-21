# Retro

Answered on 20 and 21 Dec 2026. The answers are mine, from dictation; Claude tidied them and added the dates, numbers and commits from the git history (see question 4).

## 1. The hardest bug I hit, and how I found it

The plumbing was not the hard part. I went through the 14 REST API calls and the connection with the database, and that was almost easy. The hard part was getting an accurate reading from real API usage.

To do that I got a Gemini API key and worked on it. Once the integration was done, the savings values looked almost right, but when I checked them model by model, the readings at the beginning were not good. The value was too high at the start. I checked certain models, like GPT-6.3 Astra, one by one. After recalculating those and fixing the prompt, and running it a few more times, I got the right final output and the right amount that can be saved.

The same kind of problem showed up on the home page example, which is a support bot on GPT-6.3 Astra. Its steps went from $3,040, minus $1,900, minus $310, to $412, so $418 of the saving had no step to explain it. The missing piece was the batch step. I added it and placed the caching bar where the model switch leaves off, so every step now adds up to the total (fixed on 19 Dec). The engine has a test for exactly this: the savings from each lever have to add up to the total, so a lever can't be counted twice.

What worked in the end was checking the numbers by hand against the price pages, one model at a time, instead of trusting that a green test meant a right answer.

## 2. A decision I reversed during the week, and what changed my mind

The decision I reversed was the UI. I got a UI from Figma and thought I would like it, but in the end I didn't, so I started again from scratch. I then got an interactive UI and made every single part of it by hand. It looks minimal, and for this use case it works fine.

I also reversed a plan for the landing page. I wanted to add a video track to it using a 3D model that I built in Blender. When I started, the landing page broke: it didn't look good at all and it became slow. The 3D model came out badly, so I scratched it and worked on something else instead, which was also created using prompting.

What changed my mind was that the earlier designs looked like AI slop. On 19 Dec a "final" design went live in the morning, and by the evening I had thrown it out. I went through design sites from a reel (Refero, Land-book, Httpster and others), picked real product references instead of generated ones, and chose the Ledger design, which is based on Ramp's site: a plain bone background, white cards, one yellow highlight and no decoration that doesn't carry a number. I kept the animations I had asked for, like the counting numbers and the growing bars, because they show the savings rather than decorate the page.

The lesson for me: pick the references first, then build. Changing direction late cost me an evening that could have gone into testing.

## 3. How my intake prompt evolved

For the prompting, I set up an orchestrator and wrote a prompt for every single part of the backend. The backend was clear and neat, so it was not something to worry about.

To check it, I used Gemini with BERT. At first the reasoning was quite linear: if the input says this, the output should be that, and it didn't carry any real meaning. At the beginning I had to scrape and check every single model. I came up with a final output where missing tokens and everything else work just fine. I also checked it against records from online and from the users I interviewed before.

One input that broke it, from a live test on 19 Dec: a description of a coding assistant on Claude Opus 5.5, about 15,000 requests a month. The description never said anything about quality, but the intake came back with quality set to "Must stay frontier" and no *Inferred* tag on it. That matters, because the quality bar decides which cheaper models the engine is allowed to suggest, and the visitor had no sign that it was a guess.

How it is handled: the prompt gives the model closed lists for every choice and safe defaults ("good enough" for quality, 0 for the cache and batch shares) that understate savings rather than overstate them, the reply is checked against a Zod schema in code, and every guessed field gets an *Inferred* tag on the form so the visitor checks it before any maths runs. The form always lets the visitor change the quality bar, so the report is right for what's on the form. The next fix, written up in `PROMPTS.md`, is a code check that marks quality as inferred whenever the text has no quality words.

## 4. How I used AI coding tools

I did my R&D with the Gemini Deep Research model so that I could understand how everything works. That is also an AI tool.

For development I used Claude Code. For Claude I had to write the structure, the architecture and every single parameter myself. I used AI tools for the backend, for the development and for handpicking. The UI I found online and integrated using AI tools. Without a reference, AI gives me slop, so I always give it a reference to work from.

To be plain about it: Claude wrote most of the code and tests, ran the end-to-end checks and the live test passes, and drafted the docs, including the first drafts of this file and `BUILD_LOG.md`, from the git history and my dictated answers. Every commit it made says so in its co-author line.

What I didn't trust it with: the prices, which all had to trace to an official provider page in `PRICING_SOURCES.md`; my keys and accounts, which I set up myself in Neon, Vercel, Gemini and Resend; the customer interviews, which I held myself; and the decisions about scope, design and what got merged.

One time it was wrong and I caught it: the design. Its first designs and its app icon looked AI-generated. I said the icon looked AI-made and that the designs weren't good, and sent it back to real design sites for references. Without that push, the site would have shipped with a generic look.

I already described above where things went wrong, but in the end the tools resolved all my problems.

## 5. Self-rating

- **Discipline: 7/10.** I committed on 5 separate days and kept CI green, but some days were rushed and my build log fell behind.
- **Code quality: 7/10.** The cost engine is plain, tested code with 58 passing tests, though parts of the frontend were built fast and need cleanup.
- **Design sense: 6/10.** I threw out a Figma UI and a slow 3D landing page that didn't work, and the final minimal design fits the use case better.
- **Problem-solving: 8/10.** When early savings came out too high for models like GPT-6.3 Astra, I rechecked each model, fixed the maths and the prompt, and got accurate numbers.
- **Product thinking: 7/10.** I talked to 3 real users before finishing and kept the AI to reading input only, so every price comes from code, not a guess.

Overall, the backend and the cost engine are the parts I'm most confident in, because every number can be checked by hand. The parts I'd score myself lower on, design and the write-ups, are the ones I left too late in the week. Next time I would pick the design references on day 1 and keep the build log every evening, instead of rebuilding both from the git history at the end.
