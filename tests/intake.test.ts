import { describe, expect, it } from "vitest";
import { extractJson, parseIntake } from "@/lib/intake";
import { resolveModelHint } from "@/lib/models";
import { leadSchema, workloadSchema } from "@/lib/types";

describe("intake validation", () => {
  it("accepts valid LLM JSON, fills defaults in code and marks them inferred", () => {
    const raw = JSON.stringify({
      lines: [{ label: "Support bot", modelHint: "GPT-4", requestsPerMonth: 40000, task: "chat", prefixPercent: 50 }],
    });
    const r = parseIntake(raw);
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.lines[0].requestsPerMonth).toBe(40000);
    expect(r.lines[0].inferred).toEqual(expect.arrayContaining(["inputTokens", "outputTokens", "quality"]));
    expect(r.lines[0].inferred).not.toContain("requestsPerMonth");
  });

  it("tolerates code fences around the JSON", () => {
    expect(extractJson('```json\n{"lines":[]}\n```')).toEqual({ lines: [] });
  });

  it("rejects non-JSON output so the UI falls back to the manual form", () => {
    expect(parseIntake("Sure! Here is your workload.")).toEqual({ ok: false, reason: "invalid_json" });
  });

  it("rejects output that violates the schema (bad task enum)", () => {
    const r = parseIntake(JSON.stringify({ lines: [{ label: "x", task: "poetry" }] }));
    expect(r).toEqual({ ok: false, reason: "schema" });
  });

  it("treats an empty lines array as no workload found", () => {
    expect(parseIntake('{"lines":[]}')).toEqual({ ok: false, reason: "empty" });
  });

  it("clamps absurd numbers instead of trusting them", () => {
    const r = parseIntake(JSON.stringify({ lines: [{ task: "chat", requestsPerMonth: 9e15, prefixPercent: 400 }] }));
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.lines[0].requestsPerMonth).toBe(5_000_000_000);
      expect(r.lines[0].prefixPercent).toBe(100);
    }
  });

  it("maps free-text model names to known models deterministically", () => {
    expect(resolveModelHint("GPT-4-class").id).toBe("gpt-6.2-astra");
    expect(resolveModelHint("claude haiku").id).toBe("claude-haiku-5-5");
    expect(resolveModelHint("something unknown").matched).toBe(false);
  });

  it("validates workloads and lead honeypot", () => {
    expect(workloadSchema.safeParse({ lines: [] }).success).toBe(false);
    const bot = leadSchema.safeParse({ email: "a@b.co", reportId: "abc123", intent: "save", website: "spam.com" });
    expect(bot.success).toBe(false);
  });
});
