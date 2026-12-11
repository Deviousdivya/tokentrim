import { describe, expect, it } from "vitest";
import { ASSUMPTIONS, LEVER_KEYS, evaluateLine, evaluateWorkload } from "@/lib/engine";
import type { WorkloadLine } from "@/lib/types";

const base: WorkloadLine = {
  label: "t",
  modelId: "gpt-6.2-astra",
  requestsPerMonth: 100_000,
  inputTokens: 2000,
  outputTokens: 500,
  task: "classification",
  quality: "cheapest",
  prefixPercent: 0,
  batchPercent: 0,
};

describe("cost engine", () => {
  it("computes current monthly cost from per-token prices", () => {
    const r = evaluateLine(base);
    // 100k * (2000*$8 + 500*$40)/1M = 100k * 0.036 = $3,600
    expect(r.currentCost).toBeCloseTo(3600, 2);
  });

  it("downgrades to a cheaper model that meets the quality tier", () => {
    const r = evaluateLine(base);
    expect(r.recommendedModelId).not.toBe("gpt-6.2-astra");
    expect(r.savings.downgrade).toBeGreaterThan(0);
  });

  it("never recommends a model below the required tier for must-stay-frontier", () => {
    const r = evaluateLine({ ...base, task: "agentic", quality: "frontier" });
    expect(["gpt-6.2-astra", "claude-opus-5-5", "gemini-4-carbon", "deepseek-v4-pro"]).toContain(r.recommendedModelId);
  });

  it("does NOT double-count: lever savings sum exactly to total savings", () => {
    const r = evaluateLine({ ...base, task: "chat", quality: "frontier", prefixPercent: 60, batchPercent: 50 });
    const sum = LEVER_KEYS.reduce((s, k) => s + r.savings[k], 0);
    expect(sum).toBeCloseTo(r.totalSavings, 6);
    expect(r.optimisedCost).toBeGreaterThan(0);
  });

  it("prices caching on the recommended model, not the one being replaced", () => {
    const withCache = evaluateLine({ ...base, prefixPercent: 80 });
    const noCache = evaluateLine({ ...base, prefixPercent: 0 });
    // The recommended model is far cheaper than the current one, so caching saves little in absolute terms
    // compared with what it would have saved on the replaced model.
    const onOldModel = ((2000 * 0.8 * (8 - 0.4 * 0.9 - 8 * 0.1)) / 1e6) * 100_000;
    expect(withCache.savings.caching).toBeLessThan(onOldModel);
    expect(noCache.savings.caching).toBe(0);
  });

  it("applies the 20% committed discount last, to the remaining cost", () => {
    const r = evaluateLine(base);
    const beforeCommitted = r.optimisedCost / (1 - ASSUMPTIONS.committedDiscount);
    expect(r.savings.committed).toBeCloseTo(beforeCommitted * ASSUMPTIONS.committedDiscount, 6);
  });

  it("gives no caching saving when the prefix is below the cacheable minimum", () => {
    const r = evaluateLine({ ...base, modelId: "claude-opus-5-5", quality: "frontier", task: "chat", inputTokens: 1500, prefixPercent: 50 });
    expect(r.savings.caching).toBe(0);
  });

  it("reports an already-efficient setup honestly", () => {
    const rep = evaluateWorkload({
      lines: [{ ...base, modelId: "ministral-3-3b", requestsPerMonth: 1000, inputTokens: 300, outputTokens: 10 }],
    });
    expect(rep.verdict).toBe("efficient");
    expect(rep.monthlySavings).toBeLessThan(1);
  });

  it("flags large savings for the Meterline call-to-action", () => {
    const rep = evaluateWorkload({ lines: [{ ...base, requestsPerMonth: 5_000_000 }] });
    expect(rep.verdict).toBe("meterline");
    expect(rep.annualSavings).toBeCloseTo(rep.monthlySavings * 12, 6);
  });

  it("returns at most three options, cheapest first", () => {
    const r = evaluateLine(base);
    expect(r.options.length).toBeLessThanOrEqual(3);
    for (let i = 1; i < r.options.length; i++) {
      expect(r.options[i].monthlyCost).toBeGreaterThanOrEqual(r.options[i - 1].monthlyCost);
    }
  });
});
