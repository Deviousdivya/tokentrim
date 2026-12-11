# Tests

Run everything: `npm test` (Vitest). CI also runs `npm run lint`, `npm run typecheck` and `npm run build`.

## `tests/engine.test.ts` — cost engine (10)
| Test | Covers |
|---|---|
| computes current monthly cost from per-token prices | hand-calculated $3,600 case |
| downgrades to a cheaper model that meets the quality tier | lever 1 |
| never recommends a model below the required tier for must-stay-frontier | quality gating |
| **does NOT double-count: lever savings sum exactly to total savings** | lever interaction |
| prices caching on the recommended model, not the one being replaced | lever ordering |
| applies the 20% committed discount last, to the remaining cost | committed capacity |
| gives no caching saving when the prefix is below the cacheable minimum | caching edge case |
| reports an already-efficient setup honestly | "don't invent savings" verdict |
| flags large savings for the Meterline call-to-action | $1,000/month verdict, annual = 12× |
| returns at most three options, cheapest first | top-3 comparison |

## `tests/intake.test.ts` — LLM output validation (8)
| Test | Covers |
|---|---|
| accepts valid LLM JSON, fills defaults in code and marks them inferred | normalisation + `inferred[]` |
| tolerates code fences around the JSON | JSON extraction |
| rejects non-JSON output so the UI falls back to the manual form | fallback path |
| rejects output that violates the schema (bad task enum) | schema validation |
| treats an empty lines array as no workload found | empty result |
| clamps absurd numbers instead of trusting them | numeric bounds |
| maps free-text model names to known models deterministically | `resolveModelHint` |
| validates workloads and lead honeypot | request schemas |

## `tests/csv.test.ts` — usage CSV import (2)
| Test | Covers |
|---|---|
| aggregates rows per model into average tokens per request | OpenAI/Anthropic-style export parsing |
| rejects a CSV without the needed columns | error path |

Total: 20 tests.
