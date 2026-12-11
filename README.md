# TokenTrim — free LLM cost optimizer

TokenTrim tells an engineer or founder how much of their LLM API bill is waste. Describe your workload (or just type it in plain English), and it shows what you spend today, which cheaper models meet your quality bar, and what prompt caching, batch pricing, routing and Meterline's committed capacity would add, with a shareable report and link preview. Built for the engineering lead who just got asked "why is the OpenAI bill growing?". Meterline is a fictional company created for an assignment.

**Live:** https://tokentrim-beta.vercel.app &nbsp;|&nbsp; **Demo video:** _TODO (author): add link_

## Screenshots
_TODO (author): add 3+ screenshots to `docs/` and link them here: home with AI intake, results page with headline numbers and lever chart, share card (OG image)._

## Quick start
```bash
npm install
cp .env.example .env.local   # every variable is optional; see below
npm run dev                  # http://localhost:3000
npm run lint && npm run typecheck && npm test
npm run build && npm start
```
The app works with **no environment variables**: AI intake is switched off (manual form), report URLs encode the workload, and leads are logged rather than stored.

### Environment variables (server-side only; never `NEXT_PUBLIC_` for secrets)
| Variable | Purpose |
|---|---|
| `ANTHROPIC_API_KEY` | Enables plain-English intake (Claude Haiku 5.5) |
| `LLM_DAILY_CAP_USD` | Daily ceiling for the LLM key. Default 2, clamped to 5 in code |
| `SUPABASE_URL`, `SUPABASE_SERVICE_KEY` | Storage for reports, leads and rate-limit counters. Run [`supabase/schema.sql`](supabase/schema.sql) first |
| `RESEND_API_KEY`, `RESEND_FROM` | Transactional email with the report link |
| `NEXT_PUBLIC_SITE_URL` | Public base URL for share links and OG tags |
| `IP_HASH_SALT` | Salt for hashing IPs before rate-limit keys |

### Deploy (Vercel)
```bash
npm i -g vercel
vercel login
vercel --prod        # then add the variables above in the project settings and redeploy
```

## Where things are
| | |
|---|---|
| Cost engine | [`src/lib/engine.ts`](src/lib/engine.ts) (pure, no AI) |
| Prices and tiers | [`src/lib/models.ts`](src/lib/models.ts), [PRICING_SOURCES.md](PRICING_SOURCES.md), [MODEL_TIERS.md](MODEL_TIERS.md) |
| AI intake | [`src/lib/intake.ts`](src/lib/intake.ts), [PROMPTS.md](PROMPTS.md) |
| Abuse protection | [`src/lib/guard.ts`](src/lib/guard.ts), [ARCHITECTURE.md](ARCHITECTURE.md) |
| Docs | [ARCHITECTURE](ARCHITECTURE.md) · [TESTS](TESTS.md) · [BUILD_LOG](BUILD_LOG.md) · [RETRO](RETRO.md) · [GTM](GTM.md) · [UNIT_ECONOMICS](UNIT_ECONOMICS.md) · [METRICS](METRICS.md) · [LANDING_COPY](LANDING_COPY.md) · [CUSTOMER_CONVERSATIONS](CUSTOMER_CONVERSATIONS.md) |

## Decisions
1. **AI only at the front door.** The LLM turns words into form fields; all costs and recommendations are deterministic code. Reproducible, auditable, and the tool works with AI off. Trade-off: no "smart" free-text recommendations.
2. **Review before calculation, with inferred badges.** Slower than auto-running, but a wrong guessed token count would silently corrupt every number, and trust is the product.
3. **Levers applied in a fixed order, each on what the previous left** (downgrade → routing → caching → batch → committed). Savings sum exactly to the total and caching is priced on the model you will actually use. Trade-off: the per-lever split depends on order; we state it on the page.
4. **Unconfirmed prices are shown, flagged, not hidden.** Open-weight prices could not be verified; omitting them would break a requirement, silently guessing would break trust. The UI warns on affected lines.
5. **Works with no database.** Without Supabase, report URLs are self-contained (base64 of the workload). Trade-off: long URLs and no lead storage until a database is configured, in exchange for zero-setup local runs and graceful degradation if the DB is down.

## Status and known gaps
Core MVP is implemented. Not done, by design or lack of data: customer conversations, demo video/screenshots, per-model benchmark scores (tiers are size-class judgment, see MODEL_TIERS.md), verified open-weight and Gemini Flash-Lite prices, bonus features, and a Lighthouse run on the deployed URL.
