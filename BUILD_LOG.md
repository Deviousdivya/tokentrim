# Build log

> Honesty note: this file only contains entries for days that actually happened. Days 2–6 must be written by the author on the day they happen (the brief compares this file with git history). Do not back-fill.

## Day 1 — 2026-12-11
**Hours worked:** TBD (author to fill in)
**Shipped today:** Project scaffold (Next.js 16 + TypeScript), deterministic five-lever cost engine, model/price table for six providers, Zod-validated AI intake with graceful fallback, per-IP rate limiting and a hard daily LLM spend cap, report page with lever chart, shareable URL with dynamic OG image, lead capture (Supabase + Resend), 18 tests, CI workflow, and the engineering and entrepreneurial documents.
**Learned:** Official pricing pages are harder to read than expected: Groq lists "contact sales" for Llama, Together lists no inference prices for Llama, Mistral has no "Medium" row, and Gemini's page truncated in the fetch. Those prices are flagged UNVERIFIED rather than hidden. Satori (OG images) needs `display:flex` on any element with more than one child.
**Stuck on:** Verified open-weight prices; getting real per-model benchmark scores for MODEL_TIERS.md.
**Tomorrow:** Run the intake against a real API key and record the inputs that break it; deploy; book the three customer conversations.

## Day 2 — YYYY-MM-DD
**Hours worked:** 
**Shipped today:** 
**Learned:** 
**Stuck on:** 
**Tomorrow:** 

## Day 3 — YYYY-MM-DD
**Hours worked:** 
**Shipped today:** 
**Learned:** 
**Stuck on:** 
**Tomorrow:** 

## Day 4 — YYYY-MM-DD
**Hours worked:** 
**Shipped today:** 
**Learned:** 
**Stuck on:** 
**Tomorrow:** 

## Day 5 — YYYY-MM-DD
**Hours worked:** 
**Shipped today:** 
**Learned:** 
**Stuck on:** 
**Tomorrow:** 

## Day 6 — YYYY-MM-DD
**Hours worked:** 
**Shipped today:** 
**Learned:** 
**Stuck on:** 
**Tomorrow:** 

## Assumptions made (instead of asking, per the brief)
- Product name: **TokenTrim**.
- "Current" models are the ones on the providers' pricing pages on 2026-12-11. Tier labels (flagship/mid/smallest) are our reading of those lists. DeepSeek has two current models; Mistral has no Medium.
- Committed capacity = flat 20% off list, applied last.
- Cache hit rate 90%, minimum cacheable prefix 1,024 tokens, routing splits 5–40% by task (see ARCHITECTURE.md and the report's Assumptions).
- DeepSeek priced at peak hours; Gemini 3.8 Flash at its current (pre-2027) price.
- Without a configured database the app still works: report URLs encode the workload and leads are logged, not stored.
- LLM budget: $2/day default cap (the brief's limit is $5/day).
