# Pricing sources

All prices are USD per 1M tokens, copied into [`src/lib/models.ts`](src/lib/models.ts). "Checked" is the date the official page was fetched. Rows marked **UNVERIFIED** could not be confirmed on an official page and are flagged in the product UI too.

## OpenAI
Source: https://developers.openai.com/api/docs/pricing (redirect target of platform.openai.com/docs/pricing), Standard tier, short context. Checked 2026-12-11.
- gpt-6.2-astra (flagship): input $8.00 / output $40.00 — cached input $0.40 — batch = 50% of standard
- gpt-6.2-sol (mid): input $2.00 / output $10.00 — cached input $0.10
- gpt-6-luna (smallest): input $0.10 / output $0.50 — cached input $0.01
- Tier labels (flagship / mid / smallest) are our reading of the price list; the page does not label them.

## Anthropic
Source: https://platform.claude.com/docs/en/about-claude/pricing — checked 2026-12-11.
- Claude Opus 5.5: input $4 / output $20 — 5-min cache write $5 / cache read $0.20 — batch $2 / $10
- Claude Sonnet 5.5: input $2 / output $10 — cache write $2.50 / read $0.10 — batch $1 / $5
- Claude Haiku 5.5: input $0.10 / output $0.50 (prompts ≤100k tokens; $0.50 / $2.50 above) — cache write $0.125 / read $0.01 — batch $0.05 / $0.25
- Prompt caching: write 1.25× base input (5-min), read 0.05–0.1× base input. Batch API: 50% off.

## Google (Gemini)
Source: https://aistudio.google.com/docs/pricing (redirect target of ai.google.dev/gemini-api/docs/pricing) — checked 2026-12-11.
- gemini-4-carbon (flagship): input $4.00 / output $20.00 — context cache read $0.20 — batch 50%
- gemini-3.8-flash (mid): input $0.75 / output $3.75 until 2026-12-31, then $1.50 / $7.50 — cache read $0.075. **We use the current promotional price**; the report notes the 1 Jan 2027 increase.
- gemini-3.5-flash-lite (smallest): input $0.30 / output $2.50 — cache read $0.03 — **PARTLY VERIFIED**: input/output ($0.30 / $2.50) also appear on Google's own model page https://deepmind.google/models/gemini/flash-lite/ and several price trackers (checked 2026-12-11); the cache and batch figures come from a single third-party source, so re-check them on the official pricing page.
- Context-cache storage fees ($/1M tokens/hour) are not modelled.

## Mistral
Source: https://docs.mistral.ai/inference/pricing (Standard tier) — checked 2026-12-11.
- Mistral Large 4 (flagship): input $0.70 / output $2.10 — cached input $0.07
- Mistral Small 4 (mid): input $0.15 / output $0.60 — no cached price
- Ministral 3 3B (smallest): input $0.10 / output $0.10
- No "Mistral Medium" row exists on the page, so Small fills the mid slot. Batch = 50% off, per the FAQ on https://mistral.ai/pricing (the docs table's batch values did not extract).

## DeepSeek
Source: https://api-docs.deepseek.com/quick_start/pricing — checked 2026-12-11. We use **peak-hour** prices (the conservative choice); off-peak is half.
- deepseek-v4-pro: cache-miss input $1.32 / output $3.96 — cache-hit $0.044
- deepseek-flash: cache-miss input $0.30 / output $1.20 — cache-hit $0.006
- DeepSeek lists only two current models, so there is no third tier. No batch API listed.

## Open-weight (Llama on Groq)
Source: https://console.groq.com/docs/models — checked 2026-12-11. The page lists Llama 3.1 8B and 3.3 70B as "Contact sales", and https://www.together.ai/pricing had no Llama inference prices. **All three prices below are UNVERIFIED by an official page.** Third-party trackers (e.g. https://www.cloudzero.com/blog/groq-pricing/, https://computeprices.com/providers/groq/models/llama-3-3-70b, checked 2026-12-11) agree on 70B $0.59/$0.79 and 8B $0.05/$0.08; no tracker was found for Llama 4 Maverick on Groq, so that row is an estimate. Replace with a quote or an official page before launch.
- llama-4-maverick: $0.20 / $0.60 — UNVERIFIED
- llama-3.3-70b-versatile: $0.59 / $0.79 — UNVERIFIED
- llama-3.1-8b-instant: $0.05 / $0.08 — UNVERIFIED
- No prompt-caching or batch discount is assumed.

## Meterline
- Committed capacity: flat 20% off list price (assumption given in the assignment brief).
