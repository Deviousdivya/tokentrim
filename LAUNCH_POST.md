# Launch post (X thread draft)

**1/** Most teams pick one LLM at launch and never revisit it. Classification jobs end up on a frontier model, nothing is cached, nothing is batched. We built a free tool that shows how much that costs you: https://tokentrim-beta.vercel.app

**2/** Type your workload in plain English ("support bot on GPT-4-class models, 40k chats a month, long system prompt, nightly job tagging 200k tickets"). An LLM fills the form. You review every number it guessed before anything is calculated.

**3/** The maths is plain code, not AI: current spend from published prices, then cheaper-model fit by task and quality bar, prompt caching on your repeated prefix, batch pricing for what can wait 24h, routing for easy requests. Same input, same answer.

**4/** Levers are applied in order so nothing is counted twice (caching on a model you are about to replace is not a saving). The chart shows what each lever contributes.

**5/** If your setup is already efficient, it says so. Under $50/month of savings gets "you're fine", not an invented number.

**6/** Every report has a public link and a share card with your savings figure. No email or company on it. Models, volumes and savings only.

**7/** Honest limits: quality tiers are judgment backed by public benchmarks, and a few open-weight prices are flagged unverified. Run your own evals before switching. Built by Meterline (a fictional company, for an assignment). Feedback welcome.
