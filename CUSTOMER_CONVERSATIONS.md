# Customer conversations

Notes from three real calls, 10 to 15 minutes each, with people who pay for LLM APIs. People are named by initials only. The notes are mine; Claude tidied my dictation into this format.

## Conversation 1: S.

- **Role:** freelancer who runs his own freelancing business
- **Company stage:** solo freelancer
- **Approximate monthly LLM spend:** not shared (I didn't ask); his first month on the API came to about $384
- **How and when we talked:** phone call, 20 Dec 2026

He builds things for clients with the Claude API. He is new to Claude Code: he started with Claude itself, found the building process fine, and then wanted to add automation, so he started using Claude Code with the API.

The first time he used it, he didn't set a spending limit. He used Sonnet, and he didn't understand at the start that running Claude Code on the API, paid per token, costs far more than the roughly $20 he was used to for a Claude Code session. His first bill came to around $384. He made some mistakes at the beginning that made the bill far higher than it should have been.

He understood the problem after that first bill and learned how API calls and Claude Code are charged. Now he uses Claude Code on the API only where it's needed, for the automation part. His team gets the Claude Code plan instead of the API, because the API would be too expensive for everyone.

**In his words:**
- "I couldn't able to understand that the billing would be different for these API calls. I kind of overspent on the first time, around like $300."
- "As I'm owner of it, I can manage it with the saved money. But if I'm intending to give it to my team, it would be expensive."
- "So for now, I'm providing them a Claude Code plan itself. If things get better, I will plan to go with the API calls."

**Most surprising thing:** he got a bill of around $384 the first time, with no limit set, before he understood how the API charges compare with what he was used to paying.

**What it changed in Tallymind:** the API bill is always higher than the basic plan, and people only realise it after the first bill. That's why Tallymind takes past spending as a CSV history: someone like him can load a bill like his $384 one and see how much of it could be cut, which I think is about half for him, by controlling what goes to the API.

## Conversation 2: S.G.

- **Role:** deep learning developer at a company, who also works on the backend and frontend; in his words, mostly a software developer
- **Company stage:** an established company, not a startup (size not known)
- **Approximate monthly LLM spend:** under $100 a month on the API with a basic model, plus the $20 Claude plan and a Gemini Pro plan
- **How and when we talked:** TODO (Amaresh): phone call, date

He is a fellow developer. He uses Claude Code for development and Gemini for the frontend and for visualisation. He started on the basic plans: $20 for Claude Code was fine for him early on, and the Gemini Pro plan works well for development, design and visualisation.

When he wanted to go past the plan's usage limit, he moved to the Claude Code API, and found the API is much costlier than a normal plan. To save tokens, instead of attaching documents like PDFs, he copies the text out and pastes it in. That alone cut his bill by almost half.

On the Gemini side he built a set of automations, and for services he uses the Grok API, which is paid. He works hard on keeping his prompts efficient, and he doesn't write them himself: he uses a higher-end model through the Claude Code API to write the prompts. Because of that, he doesn't get high bills while building or while the project is used.

After he optimised the prompt for the Gemini API, the cost per customer stays low: the most it reaches is about $10 per customer, in his testing.

**In his words:**
- TODO (Amaresh): a sentence he said, as close to his words as you remember
- TODO (Amaresh): a second one
- TODO (Amaresh): a third one

**Most surprising thing:** pasting the text of a document instead of attaching the PDF cut his bill by almost half.

**What it changed in Tallymind:** TODO (Amaresh): one or two sentences on what you built or changed because of this call.

## Conversation 3: TODO (Amaresh): initials

- **Role:** startup founder
- **Company:** NexArc Technology
- **Company stage:** early-stage startup, a private limited company with a development team of four plus interns, building its website
- **Approximate monthly LLM spend:** TODO (Amaresh): roughly what he spends a month; he said he pays a lot
- **How and when we talked:** TODO (Amaresh): phone call, date

He is a friend I met through a startup on Wellfound. His company got Claude API credits for its development, and he has used Claude Code with the API from the start.

He is now exploring a new OpenAI product, Skydive, for new development work, and he wants to move to OpenAI calls to automate how the whole team is managed. He said it was very good, but way too fast: when he gives it a prompt by voice or text, it starts working before he has even finished. Those API calls still cost money.

He uses Skydive for team management, for keeping track of customer goals, and for some development. He tried audio-to-audio prompts with it. Skydive is intelligent, but when he talks a prompt out, it carries a lot of random words, and that pushes his API bill up. A better prompt gets him better output, so he wants prompts tailored and optimised from the beginning. He said he pays a lot of money for this.

I suggested he use Tallymind to get to a structured prompt with fewer tokens, so his development costs less and his workflow is more structured. He said he intends to use it.

**In his words** (as I remember them):
- "I have to optimise the prompts myself."
- "After optimising, I get efficient output for a lower bill from both models."
- "I pay so much money for this."

**Most surprising thing:** the new tool was too fast for him: it acts before he finishes the prompt, and he still pays for those calls.

**What it changed in Tallymind:** it confirmed that the bill depends on both the model and the prompt, and that a team paying a lot for API calls could save a lot of money with Tallymind. That's why each report compares models side by side for the same workload, so a founder like him can see the cheaper model before switching.
