import { describe, expect, it } from "vitest";
import { parseUsageCsv } from "@/lib/csv";

describe("usage CSV import", () => {
  it("aggregates rows per model into average tokens per request", () => {
    const csv = "date,model,n_requests,input_tokens,output_tokens\n2026-11-01,gpt-4o,100,200000,20000\n2026-11-02,gpt-4o,100,100000,10000\n";
    const r = parseUsageCsv(csv);
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.lines[0].requestsPerMonth).toBe(200);
      expect(r.lines[0].inputTokens).toBe(1500);
      expect(r.lines[0].inferred).toContain("quality");
    }
  });
  it("rejects a CSV without the needed columns", () => {
    expect(parseUsageCsv("a,b\n1,2\n").ok).toBe(false);
  });
});
