# Architecture

## System diagram
```mermaid
flowchart LR
  U[Visitor browser<br/>Next.js client] -->|1. description text| I[/api/intake<br/>serverless/]
  I -->|rate limit + daily cap check| G[(Counters<br/>Supabase / memory)]
  I -->|2. prompt, 12s timeout| L[Claude Haiku 5.5]
  L -->|raw JSON text| I
  I -->|3. Zod validate + defaults + inferred flags| U
  U -->|4. user reviews + edits lines| U
  U -->|5. validated lines| R[/api/report/]
  R --> D[(Supabase: reports)]
  R -->|report id| U
  U -->|6. navigate| P[/r/:id server component/]
  P --> D
  P -->|deterministic| E[Cost engine<br/>src/lib/engine.ts]
  P --> O[/r/:id/opengraph-image/]
  U -->|7. email| LD[/api/lead/]
  LD --> D
  LD --> M[Resend email]
```

## Data flow: plain English → final report
1. The visitor types a description (max 1,500 chars). `POST /api/intake` checks per-IP rate limit (8/hour), reserves worst-case cost against the daily cap, then calls the LLM.
2. The raw text is parsed and validated against a Zod schema. Model names are mapped to priced models by code. Missing numbers get per-task defaults and are listed in `inferred[]`.
3. The form is filled with those lines and **inferred values are badged**. Nothing is calculated until the visitor clicks "Show my savings".
4. `POST /api/report` validates the lines again, stores them (or encodes them into the URL if no database is configured) and returns an id.
5. `/r/[id]` is a server component: it loads the lines and runs the pure engine `evaluateWorkload()`. The same function renders the page, the metadata and the OG image, so the three can never disagree.
6. Email is requested only on the results page; email and company are stored in `leads`, never in `reports`, so the public page cannot leak them.

## Why this stack
- **Next.js (App Router) + TypeScript.** One repo for UI, serverless API routes and the dynamic OG image (`next/og`); server components make the public report SEO- and crawler-friendly with correct meta tags (a client-only SPA would not give link previews). TypeScript because money maths and schema boundaries are where bugs hide.
- **Zod** for every trust boundary (LLM output, request bodies).
- **Supabase over REST (no SDK)**: Postgres, free tier, one atomic `bump_counter` function for rate limits and spend. Fewer dependencies, smaller bundle.
- **Plain CSS, no UI kit**: Lighthouse performance and a distinctive look at no bundle cost.
- **Engine as a pure module** with no I/O: trivially testable (18 tests) and reusable for the OG image.

## How LLM cost and latency stay bounded
- One cheap model, `max_tokens` 1000, input capped at 1,500 chars, `temperature 0`: worst case ≈ $0.0007 and ≈ 3 s per call.
- **Per-IP limit**: 8 intake calls/hour (hashed IP, salted, never stored raw).
- **Hard daily cap** (`LLM_DAILY_CAP_USD`, default $2, clamped to $5 in code). Worst-case cost is *reserved* in an atomic counter before the call, so concurrent requests cannot overshoot. At ≈ $0.0007 per reservation, $2 allows ≈ 2,800 calls/day; the cap bounds spend even if the IP limit is bypassed.
- **When the cap is hit**: the endpoint returns `cap_reached`; the UI shows "our free AI budget is used up" and the manual form keeps working. If the counter store itself fails, the endpoint **fails closed** (no LLM call).
- 12 s timeout; any failure falls back to the manual form. The cost engine uses no LLM, so the main path has no external latency.
- Lead form: 5 submissions/IP/hour, honeypot field, email validation, strict length limits.

## What changes at 10,000 reports/day
- ~0.12 reports/s average, bursty on a launch day. Compute is trivial (the engine is microseconds); the risk is the database and the LLM.
- Replace per-request Supabase counters with Redis/Upstash (or Vercel KV) for rate limits: fewer round trips, native TTL.
- Cache the report page (`revalidate` by id) and the OG PNG on the CDN; reports are immutable so they cache forever, with a version key for price updates.
- Add a queue for email sends and lead writes so the API response never waits on Resend.
- Put Cloudflare/Vercel bot protection (Turnstile) on the lead form; add per-account spend alerts on the LLM key.
- Version price tables and snapshot the price version into each stored report so old links do not silently change; add a nightly job (bonus "price-change alerts") to re-run saved reports.
- Move LLM intake to provider-native JSON mode with a fallback provider; track fallback rate.
