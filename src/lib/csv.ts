import { resolveModelHint } from "./models";
import { MAX_LINES, lineSchema, type WorkloadLine } from "./types";
import type { IntakeField, IntakeLine } from "./intake";

export const MAX_CSV_BYTES = 1_000_000;
export const MAX_CSV_ROWS = 20_000;

/** Split one CSV line, honouring double-quoted fields. */
function splitRow(line: string): string[] {
  const out: string[] = [];
  let cur = "";
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (c === '"') {
      if (quoted && line[i + 1] === '"') { cur += '"'; i++; } else quoted = !quoted;
    } else if (c === "," && !quoted) { out.push(cur); cur = ""; } else cur += c;
  }
  out.push(cur);
  return out.map((s) => s.trim());
}

export type CsvResult = { ok: true; lines: IntakeLine[] } | { ok: false; message: string };

/**
 * Parses a usage export from the OpenAI or Anthropic console (columns are matched by name, not position):
 * a model column, token columns (input/output) and optionally a request-count column.
 * Without a request-count column each row is counted as one request. Assumes the file covers ONE month; the user reviews it.
 */
export function parseUsageCsv(text: string): CsvResult {
  if (text.length > MAX_CSV_BYTES) return { ok: false, message: "That file is too large (max 1 MB)." };
  const rows = text.split(/\r?\n/).filter((r) => r.trim());
  if (rows.length < 2) return { ok: false, message: "The CSV needs a header row and at least one data row." };
  if (rows.length > MAX_CSV_ROWS) return { ok: false, message: `Too many rows (max ${MAX_CSV_ROWS}).` };
  const header = splitRow(rows[0]).map((h) => h.toLowerCase());
  const find = (...re: RegExp[]) => header.findIndex((h) => re.some((r) => r.test(h)));
  const iModel = find(/model/);
  const iIn = find(/^(uncached_)?input.*tokens?$/, /input_tokens|prompt_tokens/);
  const iOut = find(/output.*tokens?$/, /completion_tokens/);
  const iReq = find(/request/, /^n_requests$/, /num_model_requests/);
  if (iModel < 0 || iIn < 0 || iOut < 0) {
    return { ok: false, message: "Could not find model, input-token and output-token columns. Export the usage CSV from your provider console and try again." };
  }
  const agg = new Map<string, { req: number; inp: number; out: number }>();
  for (const row of rows.slice(1)) {
    const c = splitRow(row);
    const model = c[iModel];
    const inp = Number(c[iIn]);
    const out = Number(c[iOut]);
    if (!model || !Number.isFinite(inp) || !Number.isFinite(out)) continue;
    const req = iReq >= 0 && Number.isFinite(Number(c[iReq])) && Number(c[iReq]) > 0 ? Number(c[iReq]) : 1;
    const a = agg.get(model) ?? { req: 0, inp: 0, out: 0 };
    a.req += req; a.inp += inp; a.out += out;
    agg.set(model, a);
  }
  if (agg.size === 0) return { ok: false, message: "No usable rows found in the CSV." };

  const lines: IntakeLine[] = [];
  for (const [model, a] of [...agg.entries()].sort((x, y) => y[1].inp - x[1].inp).slice(0, MAX_LINES)) {
    const resolved = resolveModelHint(model);
    const inferred: IntakeField[] = ["quality", "prefixPercent", "batchPercent"];
    if (!resolved.matched) inferred.push("modelId");
    const candidate: WorkloadLine = {
      label: model,
      modelId: resolved.id,
      requestsPerMonth: Math.round(a.req),
      inputTokens: Math.max(1, Math.round(a.inp / a.req)),
      outputTokens: Math.max(0, Math.round(a.out / a.req)),
      task: "chat",
      quality: "good_enough",
      prefixPercent: 0,
      batchPercent: 0,
    };
    const checked = lineSchema.safeParse({
      ...candidate,
      requestsPerMonth: Math.min(candidate.requestsPerMonth, 5_000_000_000),
      inputTokens: Math.min(candidate.inputTokens, 2_000_000),
      outputTokens: Math.min(candidate.outputTokens, 500_000),
    });
    if (checked.success) lines.push({ ...checked.data, inferred });
  }
  return lines.length ? { ok: true, lines } : { ok: false, message: "No usable rows found in the CSV." };
}
