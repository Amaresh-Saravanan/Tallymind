# Retro

> TODO (Amaresh): these answers are in your own words from 20 Dec, with only the dictation tidied. The brief asks for 150 to 400 words per answer, and each one below is still short of that. Each answer has a TODO note saying what the brief asks for that isn't there yet. Fill those in, read it all once, then delete every TODO note, this one included.

## 1. The hardest bug I hit, and how I found it

The plumbing was not the hard part. I went through the 14 REST API calls and the connection with the database, and that was almost easy. The hard part was getting an accurate reading from real API usage.

To do that I got a Gemini API key and worked on it. Once the integration was done, the savings values looked almost right, but when I checked them model by model, the readings at the beginning were not good. The value was too high at the start. I checked certain models, like GPT-6.3 Astra, one by one. After recalculating those and fixing the prompt, and running it a few more times, I got the right final output and the right amount that can be saved.

> TODO (Amaresh): the brief asks what you suspected, what you tried and what worked. Add what you first thought was causing the high value, one thing you tried that didn't fix it, and what the actual fix was.

## 2. A decision I reversed during the week, and what changed my mind

The decision I reversed was the UI. I got a UI from Figma and thought I would like it, but in the end I didn't, so I started again from scratch. I then got an interactive UI and made every single part of it by hand. It looks minimal, and for this use case it works fine.

I also reversed a plan for the landing page. I wanted to add a video track to it using a 3D model that I built in Blender. When I started, the landing page broke: it didn't look good at all and it became slow. The 3D model came out badly, so I scratched it and worked on something else instead, which was also created using prompting.

> TODO (Amaresh): add what exactly made you stop liking the Figma UI, and how you knew the 3D page was too slow (for example how long it took to load, or what broke).

## 3. How my intake prompt evolved

For the prompting, I set up an orchestrator and wrote a prompt for every single part of the backend. The backend was clear and neat, so it was not something to worry about.

To check it, I used Gemini with BERT. At first the reasoning was quite linear: if the input says this, the output should be that, and it didn't carry any real meaning. At the beginning I had to scrape and check every single model. I came up with a final output where missing tokens and everything else work just fine. I also checked it against records from online and from the users I interviewed before. In my case the final output is accurate.

> TODO (Amaresh): the brief asks you to "show one input that broke an early version and how you fixed it". Add one real sentence a user typed (or you tested) that gave a wrong result, what came out wrong, and what you changed in the prompt or schema. PROMPTS.md describes the "inferred" list and the schema check if you want to point to them.

## 4. How I used AI coding tools

I did my R&D with the Gemini Deep Research model so that I could understand how everything works. That is also an AI tool.

For development I used Claude Code. For Claude I had to write the structure, the architecture and every single parameter myself. I used AI tools for the backend, for the development and for handpicking. The UI I found online and integrated using AI tools. Without a reference, AI gives me slop, so I always give it a reference to work from.

I already described above where things went wrong, but in the end the tools resolved all my problems.

> TODO (Amaresh): the brief also asks what you didn't trust the AI tools with, and for one time they were wrong and you caught it. Add both.

## 5. Self-rating

- **Discipline: 7/10.** I committed on 5 separate days and kept CI green, but some days were rushed and my build log fell behind.
- **Code quality: 7/10.** The cost engine is plain, tested code with 58 passing tests, though parts of the frontend were built fast and need cleanup.
- **Design sense: 6/10.** I threw out a Figma UI and a slow 3D landing page that didn't work, and the final minimal design fits the use case better.
- **Problem-solving: 8/10.** When early savings came out too high for models like GPT-6.3 Astra, I rechecked each model, fixed the maths and the prompt, and got accurate numbers.
- **Product thinking: 7/10.** I talked to 3 real users before finishing and kept the AI to reading input only, so every price comes from code, not a guess.

> TODO (Amaresh): change any score that doesn't feel honest, and add a sentence or two of your own to whichever area matters most to you, to reach 150 words.
