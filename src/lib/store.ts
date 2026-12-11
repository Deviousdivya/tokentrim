import { randomBytes } from "node:crypto";
import { decodeInlineId, encodeInlineId } from "./reportId";
import { workloadSchema, type Lead, type Workload } from "./types";

/**
 * Persistence via Supabase's REST API (no SDK, fewer dependencies).
 * Without SUPABASE_URL / SUPABASE_SERVICE_KEY everything still works:
 * reports become self-contained URLs, counters are per-instance memory, leads are logged only.
 */
const url = () => process.env.SUPABASE_URL?.replace(/\/$/, "");
const key = () => process.env.SUPABASE_SERVICE_KEY;
export const dbConfigured = () => Boolean(url() && key());

function headers(extra: Record<string, string> = {}) {
  return {
    apikey: key()!,
    authorization: `Bearer ${key()!}`,
    "content-type": "application/json",
    ...extra,
  };
}

const memory = new Map<string, number>();

/** Atomically add `delta` to a counter and return the new value. */
export async function bump(counter: string, delta = 1): Promise<number> {
  if (!dbConfigured()) {
    const next = (memory.get(counter) ?? 0) + delta;
    memory.set(counter, next);
    return next;
  }
  const res = await fetch(`${url()}/rest/v1/rpc/bump_counter`, {
    method: "POST",
    headers: headers(),
    body: JSON.stringify({ k: counter, delta }),
  });
  if (!res.ok) throw new Error(`counter rpc ${res.status}`);
  return Number(await res.json());
}

export async function saveReport(w: Workload): Promise<string> {
  if (!dbConfigured()) return encodeInlineId(w);
  const id = randomBytes(7).toString("base64url");
  const res = await fetch(`${url()}/rest/v1/reports`, {
    method: "POST",
    headers: headers({ prefer: "return=minimal" }),
    body: JSON.stringify({ id, lines: w.lines }),
  });
  if (!res.ok) return encodeInlineId(w); // never lose the user's report because the DB hiccuped
  return id;
}

/** Public workload for a report id. Never returns email or company. */
export async function getWorkload(id: string): Promise<Workload | null> {
  const inline = decodeInlineId(id);
  if (inline) return inline;
  if (!dbConfigured() || !/^[A-Za-z0-9_-]{6,20}$/.test(id)) return null;
  const res = await fetch(`${url()}/rest/v1/reports?id=eq.${encodeURIComponent(id)}&select=lines`, {
    headers: headers(),
    cache: "no-store",
  });
  if (!res.ok) return null;
  const rows = (await res.json()) as Array<{ lines: unknown }>;
  if (!rows[0]) return null;
  const parsed = workloadSchema.safeParse({ lines: rows[0].lines });
  return parsed.success ? parsed.data : null;
}

export async function saveLead(lead: Lead): Promise<boolean> {
  if (!dbConfigured()) {
    console.log("[lead] db not configured, not persisted");
    return false;
  }
  const { website: _honeypot, ...row } = lead;
  void _honeypot;
  const res = await fetch(`${url()}/rest/v1/leads`, {
    method: "POST",
    headers: headers({ prefer: "return=minimal" }),
    body: JSON.stringify({
      email: row.email,
      company: row.company,
      role: row.role,
      spend_band: row.spendBand,
      report_id: row.reportId,
      intent: row.intent,
    }),
  });
  return res.ok;
}

export interface AlertRow {
  id: number;
  email: string;
  report_id: string;
  last_savings: number | null;
}

/** Leads who asked for the report or price alerts; used by the daily price-change job. */
export async function listAlertLeads(limit = 500): Promise<AlertRow[]> {
  if (!dbConfigured()) return [];
  const res = await fetch(
    `${url()}/rest/v1/leads?intent=in.(save,price_alert)&select=id,email,report_id,last_savings&order=id.asc&limit=${limit}`,
    { headers: headers(), cache: "no-store" },
  );
  return res.ok ? ((await res.json()) as AlertRow[]) : [];
}

export async function setLastSavings(id: number, value: number): Promise<void> {
  if (!dbConfigured()) return;
  await fetch(`${url()}/rest/v1/leads?id=eq.${id}`, {
    method: "PATCH",
    headers: headers({ prefer: "return=minimal" }),
    body: JSON.stringify({ last_savings: value }),
  });
}
