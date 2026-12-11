import { workloadSchema, type Workload } from "./types";

/** Self-contained report id used when no database is configured: the workload itself, base64url-encoded. */
export function encodeInlineId(w: Workload): string {
  const slim = w.lines.map((l) => [
    l.label,
    l.modelId,
    l.requestsPerMonth,
    l.inputTokens,
    l.outputTokens,
    l.task,
    l.quality,
    l.prefixPercent,
    l.batchPercent,
  ]);
  return "c~" + Buffer.from(JSON.stringify(slim)).toString("base64url");
}

export function decodeInlineId(id: string): Workload | null {
  if (!id.startsWith("c~")) return null;
  try {
    const rows = JSON.parse(Buffer.from(id.slice(2), "base64url").toString("utf8")) as unknown[][];
    const parsed = workloadSchema.safeParse({
      lines: rows.map((r) => ({
        label: r[0],
        modelId: r[1],
        requestsPerMonth: r[2],
        inputTokens: r[3],
        outputTokens: r[4],
        task: r[5],
        quality: r[6],
        prefixPercent: r[7],
        batchPercent: r[8],
      })),
    });
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}
