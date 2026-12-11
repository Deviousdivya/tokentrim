# Metrics

A lead-gen tool people use a few times a year should not be judged on daily actives.

## North Star: qualified calls booked per week
(Reports where the user entered an email **and** requested a call, with ≥ $1,000/month of modelled savings.) It is the one number that sits between usage and revenue, and it moves only if traffic, completion, trust and targeting are all working. Vanity traffic cannot move it.

## Three input metrics
1. **Report completion rate**: reports created ÷ visitors who touched the form. Measures whether the intake (especially the AI description box) removes the hard part. Target ≥ 40%.
2. **High-savings share**: reports with > $1,000/month savings ÷ all reports. Measures whether we attract the right people. Target ≥ 10%.
3. **Share-loop coefficient**: new reports started from a shared report page ÷ reports created. Measures the growth loop. Target ≥ 0.15 (each 7 reports bring one more).
(Supporting: email-save rate from report view, call-booking rate from high-savings reports, ≥ 10%.)

## What to instrument first
Four events, all server-side so ad blockers cannot hide them, no personal data: `form_started`, `intake_used` (with outcome: ok / fallback / cap_reached), `report_created` (with savings band), `lead_submitted` (with intent). Add a `ref` parameter on shared links to attribute the loop. Also track the AI intake fallback rate and daily LLM spend vs. cap, because they decide whether the product is trustworthy and affordable.

## Numbers that should change our direction
- **Intake fallback rate > 25%**: the AI feature is hurting, not helping. Fix the prompt or make the manual form the default.
- **Report completion < 20% after 500 visitors**: the form is too heavy; collapse to one line and progressive disclosure.
- **High-savings share < 3%**: we attract the wrong audience; change channels (move from hobbyist Reddit to engineering-lead channels) before changing the product.
- **Calls booked but < 5% close after 20 calls**: either the savings claims do not survive scrutiny (fix the engine and tiers) or Meterline cannot deliver the discount (fix the offer).
- **Share loop < 0.05 after 4 weeks**: stop investing in the share card design and invest in direct outreach instead.
