# Unit economics

All figures are assumptions for a fictional business; they are meant to be argued with.

## What a converted customer is worth
- Typical qualified customer: **$25k/month LLM spend ($300k/year)**, of which ~40% moves onto Meterline's committed capacity and routing in year one = **$120k/year contracted volume**.
- Meterline resells that capacity at 20% below list but buys it at roughly 30% below list (volume commitment to providers), so **gross margin ≈ 12% of managed spend ≈ $14.4k/year**.
- Average life 24 months (usage grows as they ship more), so **LTV ≈ $28.8k gross profit**, ≈ $240k of revenue.

## Funnel (per 1,000 reports)
| Step | Rate | Count |
|---|---|---|
| Report → email saved | 13% | 130 |
| Report shows > $1,000/month savings | 12% | 120 |
| High-savings report → call booked | 10% | 12 |
| Call → paying customer | 15% | 1.8 |
→ **≈ 1.8 customers per 1,000 reports**, i.e. 1 per ~555 reports. Gross profit per 1,000 reports ≈ 1.8 × $28.8k = **$52k**, so one report is worth **≈ $52** to Meterline.

## Acquisition cost by channel (no paid budget; founder time at $60/h)
| Channel | Time | Expected reports | Customers | CAC |
|---|---|---|---|---|
| Show HN | 12 h ($720) | 300 | 0.54 | ≈ $1,330 |
| X threads + share cards | 20 h ($1,200) | 400 | 0.72 | ≈ $1,670 |
| Reddit/Discord replies | 15 h ($900) | 150 | 0.27 | ≈ $3,300 |
| Newsletter outreach | 10 h ($600) | 250 | 0.45 | ≈ $1,330 |
| Viral loop (shared cards) | ~0 marginal | 0.15 × reports | – | ≈ $0 |
Blended ≈ $1.8k per customer against $28.8k LTV: profitable by ~15×, **if the funnel rates hold**. The break-even is a CAC of $28.8k, so even a 5× worse funnel still pays back.

## Conversion rates needed to be profitable
LTV/CAC > 3 requires CAC < $9.6k, which at $60/h founder time means ≥ 1 customer per ~140 reports at current effort, i.e. an end-to-end report → customer rate of **≥ 0.7%** (we assume 0.18%). The sensitive links: close rate (15% → 5% cuts customers 3×) and the share of reports above $1,000/month.

## What must be true for $1M ARR in 18 months
Define ARR as contracted managed volume (Meterline's revenue): $1M ÷ $120k ≈ **9 customers** (≈ $130k gross profit).
Working back: 9 customers ÷ 15% close = 60 calls ÷ 10% booking = 600 high-savings leads ÷ 12% = **5,000 reports**, about 280 a month. That is modest, so volume is not the constraint. What must be true instead:
1. **Qualified, not just cheap**: the 12% high-savings rate must come from real buyers with $25k/month spend, not hobbyists. Realistically it is lower; at 4% we need 15,000 reports.
2. **Trust**: sales calls only close at 15% if the report's numbers survive the customer's own eval. Wrong savings claims kill this.
3. **Provider supply**: Meterline can actually buy capacity at ~30% below list. This is the riskiest assumption and the one to validate first.
4. If a customer is counted at $300k/year (all spend) instead, 4 customers suffice; if margin is 5% instead of 12%, profit halves but ARR as defined is unchanged.
