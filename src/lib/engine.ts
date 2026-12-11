/**
 * Deterministic cost engine. No AI is involved anywhere in this file.
 *
 * Levers are applied in a fixed order and each lever's saving is measured on the
 * cost left by the previous one, so savings can never be double-counted:
 *
 *   1. Model downgrade   - biggest lever, changes WHICH model every later lever prices against
 *   2. Routing           - only for "must stay frontier" lines; sends an easy slice to a cheaper model
 *   3. Prompt caching    - priced on the model(s) actually serving traffic after steps 1-2
 *   4. Batch pricing     - priced on what is left after caching (batch discounts stack with cache reads)
 *   5. Committed capacity- Meterline's flat discount, applied to the final list-price cost
 *
 * total savings === sum of the five lever savings (asserted in tests).
 */
import {
  MODELS,
  MODEL_BY_ID,
  REQUIRED_TIER,
  TIER_NAMES,
  qualityTier,
  type Model,
} from "./models";
import type { Task, Workload, WorkloadLine } from "./types";

export const ASSUMPTIONS = {
  /** Meterline committed-capacity discount on list price (flat, per the brief). */
  committedDiscount: 0.2,
  /** Share of cacheable prefix tokens served from cache (the rest are cache writes / misses). */
  cacheHitRate: 0.9,
  /** Providers only cache prefixes of at least this many tokens (1,024 for OpenAI and Anthropic). */
  minCacheablePrefix: 1024,
  /**
   * Share of requests that are "easy" enough for a cheaper model on a must-stay-frontier line.
   * Conservative judgment values, not measurements: see MODEL_TIERS.md.
   */
  routingSplit: {
    classification: 0.4,
    summarisation: 0.3,
    chat: 0.25,
    rag: 0.2,
    code: 0.1,
    agentic: 0.05,
  } satisfies Record<Task, number>,
  /** A downgrade must cut list cost by at least this much to be worth recommending. */
  minDowngradeGain: 0.05,
} as const;

export interface LeverSavings {
  downgrade: number;
  routing: number;
  caching: number;
  batch: number;
  committed: number;
}
export const LEVER_KEYS = ["downgrade", "routing", "caching", "batch", "committed"] as const;
export type LeverKey = (typeof LEVER_KEYS)[number];

interface Segment {
  model: Model;
  share: number;
}

export interface ModelOption {
  modelId: string;
  /** monthly cost on this model with caching + batch applied (before Meterline discount) */
  monthlyCost: number;
  tier: 0 | 1 | 2 | 3;
  tierName: string;
  isCurrent: boolean;
  tradeoff: string;
}

export interface LineResult {
  line: WorkloadLine;
  currentModelId: string;
  recommendedModelId: string;
  routedToModelId: string | null;
  routedShare: number;
  currentCost: number;
  optimisedCost: number;
  savings: LeverSavings;
  totalSavings: number;
  reason: string;
  warnings: string[];
  options: ModelOption[];
}

export interface Report {
  lines: LineResult[];
  currentMonthly: number;
  optimisedMonthly: number;
  monthlySavings: number;
  annualSavings: number;
  savingsPercent: number;
  levers: LeverSavings;
  /** meterline: > $1,000/mo, worthwhile: $50-1,000, efficient: < $50 */
  verdict: "meterline" | "worthwhile" | "efficient";
}

const PER_M = 1_000_000;

function monthlyCostOf(segments: Segment[], line: WorkloadLine): number {
  return segments.reduce(
    (sum, s) =>
      sum +
      (line.requestsPerMonth *
        s.share *
        (line.inputTokens * s.model.input + line.outputTokens * s.model.output)) /
        PER_M,
    0,
  );
}

/** Monthly saving from caching the repeated prefix on this segment mix. */
function cachingSavings(segments: Segment[], line: WorkloadLine): number {
  const prefix = (line.inputTokens * line.prefixPercent) / 100;
  if (prefix < ASSUMPTIONS.minCacheablePrefix) return 0;
  let saved = 0;
  for (const { model, share } of segments) {
    if (model.cacheRead === null) continue;
    const missPrice = model.cacheWrite ?? model.input; // Anthropic charges a write premium
    const effective =
      ASSUMPTIONS.cacheHitRate * model.cacheRead + (1 - ASSUMPTIONS.cacheHitRate) * missPrice;
    const perRequest = (prefix * (model.input - effective)) / PER_M;
    if (perRequest > 0) saved += perRequest * line.requestsPerMonth * share;
  }
  return saved;
}

/** Monthly saving from batching `batchPercent` of requests, on the cost remaining after caching. */
function batchSavings(segments: Segment[], line: WorkloadLine, costBeforeBatch: number): number {
  if (costBeforeBatch <= 0) return 0;
  // Weight each segment's discount by its share of remaining cost (approximated by list cost).
  const list = monthlyCostOf(segments, line);
  if (list <= 0) return 0;
  let weighted = 0;
  for (const s of segments) {
    if (s.model.batchFactor === null) continue;
    const segCost = monthlyCostOf([s], line);
    weighted += (segCost / list) * (1 - s.model.batchFactor);
  }
  return costBeforeBatch * (line.batchPercent / 100) * weighted;
}

function requiredTier(line: WorkloadLine) {
  return REQUIRED_TIER[line.quality];
}

function unitCost(m: Model, line: WorkloadLine): number {
  return line.inputTokens * m.input + line.outputTokens * m.output;
}

/** Cost of running the whole line on `model` with caching + batch (no routing, no Meterline discount). */
function optimisedCostOn(model: Model, line: WorkloadLine): number {
  const segs: Segment[] = [{ model, share: 1 }];
  const afterCache = monthlyCostOf(segs, line) - cachingSavings(segs, line);
  return afterCache - batchSavings(segs, line, afterCache);
}

function tradeoff(m: Model, current: Model, line: WorkloadLine): string {
  const t = qualityTier(m, line.task);
  const parts: string[] = [];
  if (m.id === current.id) parts.push("No migration work; you keep today's behaviour.");
  else if (t >= 3) parts.push("Frontier-tier for this task, so quality risk is low; still re-run your evals.");
  else if (t === 2) parts.push("Strong tier: fine for most of this workload, but spot-check hard cases.");
  else parts.push("Basic tier: cheapest, but expect visible quality loss on hard inputs.");
  if (m.provider === "DeepSeek") parts.push("Hosted in China; check your data-residency rules.");
  if (m.provider === "Llama (Groq)") parts.push("Open weights; price unverified, confirm with the host.");
  if (m.batchFactor === null && line.batchPercent > 0) parts.push("No batch discount available.");
  if (m.cacheRead === null && line.prefixPercent > 0) parts.push("No prompt-cache discount.");
  if (m.note) parts.push(m.note);
  return parts.join(" ");
}

export function evaluateLine(line: WorkloadLine): LineResult {
  const current = MODEL_BY_ID[line.modelId];
  if (!current) throw new Error(`Unknown model: ${line.modelId}`);
  const need = requiredTier(line);
  const warnings: string[] = [];
  const currentTier = qualityTier(current, line.task);
  if (currentTier < need) {
    warnings.push(
      `${current.name} is rated "${TIER_NAMES[currentTier]}" for this task, below the quality you asked for. We keep it and do not recommend a cheaper model.`,
    );
  }

  const baseSegs: Segment[] = [{ model: current, share: 1 }];
  const base = monthlyCostOf(baseSegs, line);

  // 1. Downgrade: cheapest model (by list price) that still meets the requirement.
  const eligible = MODELS.filter((m) => qualityTier(m, line.task) >= need);
  let target = current;
  if (currentTier >= need) {
    const cheapest = [...eligible].sort((a, b) => unitCost(a, line) - unitCost(b, line))[0];
    if (
      cheapest &&
      cheapest.id !== current.id &&
      unitCost(cheapest, line) <= unitCost(current, line) * (1 - ASSUMPTIONS.minDowngradeGain)
    ) {
      target = cheapest;
    }
  }
  const afterDowngradeSegs: Segment[] = [{ model: target, share: 1 }];
  const afterDowngrade = monthlyCostOf(afterDowngradeSegs, line);

  // 2. Routing: only when the line must stay frontier (otherwise downgrade already covers it).
  let segs = afterDowngradeSegs;
  let routedTo: Model | null = null;
  let routedShare = 0;
  if (line.quality === "frontier" && currentTier >= need) {
    const candidates = MODELS.filter(
      (m) =>
        qualityTier(m, line.task) >= 2 && unitCost(m, line) < unitCost(target, line) * 0.8,
    ).sort((a, b) => unitCost(a, line) - unitCost(b, line));
    if (candidates[0]) {
      routedTo = candidates[0];
      routedShare = ASSUMPTIONS.routingSplit[line.task];
      segs = [
        { model: target, share: 1 - routedShare },
        { model: routedTo, share: routedShare },
      ];
    }
  }
  const afterRouting = monthlyCostOf(segs, line);

  // 3. Caching on whatever now serves traffic.
  const caching = cachingSavings(segs, line);
  const afterCaching = afterRouting - caching;

  // 4. Batch on the remainder.
  const batch = batchSavings(segs, line, afterCaching);
  const afterBatch = afterCaching - batch;

  // 5. Meterline committed capacity.
  const committed = afterBatch * ASSUMPTIONS.committedDiscount;
  const final = afterBatch - committed;

  const savings: LeverSavings = {
    downgrade: base - afterDowngrade,
    routing: afterDowngrade - afterRouting,
    caching,
    batch,
    committed,
  };

  const options: ModelOption[] = eligible
    .map((m) => ({
      modelId: m.id,
      monthlyCost: optimisedCostOn(m, line),
      tier: qualityTier(m, line.task),
      tierName: TIER_NAMES[qualityTier(m, line.task)],
      isCurrent: m.id === current.id,
      tradeoff: tradeoff(m, current, line),
    }))
    .sort((a, b) => a.monthlyCost - b.monthlyCost)
    .slice(0, 3);

  return {
    line,
    currentModelId: current.id,
    recommendedModelId: target.id,
    routedToModelId: routedTo?.id ?? null,
    routedShare,
    currentCost: base,
    optimisedCost: final,
    savings,
    totalSavings: base - final,
    reason: buildReason(current, target, routedTo, routedShare, savings, line),
    warnings,
    options,
  };
}

function buildReason(
  current: Model,
  target: Model,
  routedTo: Model | null,
  routedShare: number,
  s: LeverSavings,
  line: WorkloadLine,
): string {
  if (target.id !== current.id) {
    return `${target.name} meets the "${line.quality.replace("_", " ")}" bar for ${line.task} work at a fraction of ${current.name}'s price.`;
  }
  if (routedTo) {
    return `Keep ${current.name} for hard requests and route about ${Math.round(routedShare * 100)}% of easy ones to ${routedTo.name}.`;
  }
  if (s.caching + s.batch > 1) {
    return `${current.name} is already the right model; the savings come from caching your repeated prefix and batching what can wait.`;
  }
  return `${current.name} is already a sensible choice; we could not find a safe saving beyond Meterline's committed-capacity discount.`;
}

export function evaluateWorkload(w: Workload): Report {
  const lines = w.lines.map(evaluateLine);
  const levers: LeverSavings = { downgrade: 0, routing: 0, caching: 0, batch: 0, committed: 0 };
  let current = 0;
  let optimised = 0;
  for (const l of lines) {
    current += l.currentCost;
    optimised += l.optimisedCost;
    for (const k of LEVER_KEYS) levers[k] += l.savings[k];
  }
  const monthlySavings = current - optimised;
  return {
    lines,
    currentMonthly: current,
    optimisedMonthly: optimised,
    monthlySavings,
    annualSavings: monthlySavings * 12,
    savingsPercent: current > 0 ? (monthlySavings / current) * 100 : 0,
    levers,
    verdict: monthlySavings > 1000 ? "meterline" : monthlySavings >= 50 ? "worthwhile" : "efficient",
  };
}
