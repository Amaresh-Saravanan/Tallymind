# Customer conversations

Notes from three real calls, 10 to 15 minutes each, with people who pay for LLM APIs. People are named by initials only. The notes are mine; Claude tidied my dictation into this format.

## Conversation 1: S.

- **Role:** freelancer who runs his own freelancing business
- **Company stage:** solo freelancer
- **Approximate monthly LLM spend:** not shared (I didn't ask); his first month on the API came to about $384
- **How and when we talked:** phone call, 20 Dec 2026

He builds things for clients with the Claude API, and moved to Claude Code with the API when he wanted automation.

The first time, he used Sonnet with no spending limit. He didn't understand that Claude Code on the API, paid per token, costs far more than the roughly $20 he was used to for a session. His first bill came to around $384.

After that he learned how API calls are charged. Now he uses the API only for the automation part, and his team gets the Claude Code plan instead, because the API would be too expensive for everyone.

**In his words:**
- "I couldn't able to understand that the billing would be different for these API calls. I kind of overspent on the first time, around like $300."
- "As I'm owner of it, I can manage it with the saved money. But if I'm intending to give it to my team, it would be expensive."
- "So for now, I'm providing them a Claude Code plan itself. If things get better, I will plan to go with the API calls."

**Most surprising thing:** a first bill of around $384, with no limit set.

**What it changed in Tallymind:** people only see the API cost after the first bill. That's why Tallymind takes past spending as a CSV history: someone like him can load a bill like his $384 one and see how much could be cut, about half in his case by my estimate, by controlling what goes to the API.

## Conversation 2: S.G.

- **Role:** deep learning developer who also works on backend and frontend
- **Company stage:** an established company, not a startup (size not known)
- **Approximate monthly LLM spend:** under $100 on the API, plus the $20 Claude plan and Gemini Pro
- **How and when we talked:** TODO (Amaresh): phone call, date

A fellow developer. He uses Claude Code for development and Gemini for frontend and visualisation, starting on the $20 Claude plan and Gemini Pro.

When he needed more than the plan's limit, he moved to the Claude Code API and found it much costlier than a plan. To save tokens, he pastes a document's text instead of attaching the PDF, which cut his bill by almost half.

He built automations on Gemini and uses the paid Grok API. A higher-end model on the Claude Code API writes his prompts, so his bills stay low. After optimising his Gemini prompt, the cost tops out at about $10 per customer in his testing.

**In his words** (as I remember them):
- "At the beginning, the $20 Claude Code works fine."
- "To save tokens, I just copy the text and paste it into the Claude chat."
- "After the API calls, on a basic model, the bill won't be more than $100."

**Most surprising thing:** pasting the text of a document instead of attaching the PDF cut his bill by almost half.

**What it changed in Tallymind:** the size of the context he sends drives his bill as much as the model does. That's why Tallymind asks for input tokens and the share of repeated context for each workload, and counts caching as a lever. I suggested he use it to cut his context further.

## Conversation 3: A.

- **Role:** startup founder
- **Company:** NexArc Technology
- **Company stage:** early-stage startup, a private limited company with a development team of four plus interns
- **Approximate monthly LLM spend:** not shared (I didn't ask); he said he pays a lot
- **How and when we talked:** phone call, 17 Dec 2026

He is a friend I met through a startup on Wellfound. His company got Claude API credits, and he has used Claude Code with the API from the start.

He is now exploring a new OpenAI product, Skydive, for team management, customer goals and some development, and wants to move the team's automation to OpenAI calls. He said it was very good but way too fast: it starts working before he has finished the prompt, and those calls still cost money.

He tried audio-to-audio prompts with it. Spoken prompts carry a lot of random words, which pushes his API bill up, so he wants prompts tailored and optimised from the beginning.

I suggested he use Tallymind to get to a structured prompt with fewer tokens. He said he intends to use it.

**In his words** (as I remember them):
- "I have to optimise the prompts myself."
- "After optimising, I get efficient output for a lower bill from both models."
- "I pay so much money for this."

**Most surprising thing:** the tool was too fast for him: it acts before he finishes the prompt, and he still pays for those calls.

**What it changed in Tallymind:** the bill depends on both the model and the prompt. That's why each report compares models side by side for the same workload, so a founder like him can see the cheaper model before switching.
