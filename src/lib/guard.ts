import { createHash } from "node:crypto";
import { bump } from "./store";

/** Hash the client IP so raw addresses are never stored. */
export function clientKey(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const ip = fwd || req.headers.get("x-real-ip") || "unknown";
  return createHash("sha256")
    .update(ip + (process.env.IP_HASH_SALT ?? "tokentrim"))
    .digest("hex")
    .slice(0, 16);
}

/** Fixed-window rate limit. Returns true if the request is allowed. Fails closed on counter errors. */
export async function rateLimit(
  scope: string,
  who: string,
  max: number,
  windowSeconds: number,
): Promise<boolean> {
  const bucket = Math.floor(Date.now() / 1000 / windowSeconds);
  try {
    const n = await bump(`rl:${scope}:${who}:${bucket}`, 1);
    return n <= max;
  } catch {
    return false;
  }
}

export const DAILY_CAP_USD = Number(process.env.LLM_DAILY_CAP_USD ?? 2);
/** Even if the env var is misconfigured, never allow more than the $5/day the brief demands. */
const HARD_CEILING_USD = 5;

/**
 * Reserve the worst-case cost of one LLM call against the global daily cap BEFORE calling.
 * When the cap is hit the endpoint returns "cap_reached" and the UI falls back to the manual form.
 * Reservations are never refunded: the cap is a ceiling on worst-case spend, not an estimate of actual spend.
 */
export async function reserveSpend(usd: number): Promise<boolean> {
  const day = new Date().toISOString().slice(0, 10);
  const cap = Math.min(DAILY_CAP_USD, HARD_CEILING_USD);
  try {
    // counters are stored in micro-dollars to stay integral
    const micro = await bump(`spend:${day}`, Math.ceil(usd * 1_000_000));
    return micro / 1_000_000 <= cap;
  } catch {
    return false;
  }
}
