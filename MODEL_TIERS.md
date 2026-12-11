# Model quality tiers

Tiers: **3 Frontier**, **2 Strong**, **1 Basic**, **0 Not recommended**. The engine requires tier 3 for "must stay frontier", ≥2 for "good enough", ≥1 for "cheapest that works". Implemented in `TASK_TIERS` and `tierCap` in [`src/lib/models.ts`](src/lib/models.ts).

## Placement by task and size class

| Task | Flagship | Mid | Smallest |
|---|---|---|---|
| Classification / extraction | 3 | 3 | 2 |
| Summarisation | 3 | 2 | 2 |
| Chat | 3 | 2 | 1 |
| RAG / Q&A | 3 | 2 | 1 |
| Code generation | 3 | 2 | 1 |
| Agentic / multi-step | 3 | 2 | 0 |

Per-model caps (a model never scores above its cap): Mistral (all) and open-weight Llama (all) are capped at 2; DeepSeek Flash is capped at 2; everything else at 3.

## Evidence for each placement
- **Classification / extraction**: small models are routinely competitive on closed-label tasks. Check task-level scores on the Artificial Analysis model leaderboard https://artificialanalysis.ai/leaderboards/models and instruction-following (IFEval) results there.
- **Chat**: human-preference rankings, https://lmarena.ai/leaderboard (text arena), show a clear gap between flagship and small models.
- **Code generation**: SWE-bench https://www.swebench.com and the LiveCodeBench board https://livecodebench.github.io/leaderboard.html show the same size-class gap.
- **Agentic / multi-step**: tool-use accuracy degrades fastest on small models: Berkeley Function-Calling Leaderboard https://gorilla.cs.berkeley.edu/leaderboard.html, and provider guidance on picking a model: https://platform.claude.com/docs/en/about-claude/models/overview, https://developers.openai.com/api/docs/models, https://ai.google.dev/gemini-api/docs/models.
- **RAG / summarisation**: faithfulness and long-context summarisation boards on Artificial Analysis (above); smaller models score lower on long contexts.

## Where we used judgment (read this)
1. **These placements are by size class, not per-model benchmark scores.** The models in the price list are newer than any single benchmark snapshot we could pull while building, so the tier for an individual model is "its size class on this task, capped by our view of its vendor's lineup". The links above are where each claim should be checked, and the first job before launch is to replace size-class placement with per-model scores from them.
2. **Mistral, DeepSeek Flash and Llama caps at 2** are conservative judgment: we do not credit them as frontier for agentic or code work.
3. **DeepSeek V4 Pro is credited as frontier (cap 3)**. It is the contested call; the UI warns about data residency.
4. **Routing split** (5–40% of requests are "easy", by task) is an assumption, not a measurement; it is deliberately low.
5. **Quality never gets "upgraded" silently.** If the user's current model is below their stated requirement, we keep it and show a warning.
