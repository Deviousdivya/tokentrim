import { NextResponse } from "next/server";
import { clientKey, rateLimit, reserveSpend } from "@/lib/guard";
import {
  MAX_INTAKE_CHARS,
  callIntakeModel,
  parseIntake,
  worstCaseCostUsd,
} from "@/lib/intake";

export const runtime = "nodejs";
export const maxDuration = 20;

type Fail = "disabled" | "rate_limited" | "cap_reached" | "too_long" | "bad_input" | "llm_failed" | "invalid_output";

function fail(reason: Fail, status: number, message: string) {
  return NextResponse.json({ ok: false, reason, message, fallback: "manual" }, { status });
}

export async function POST(req: Request) {
  let text = "";
  try {
    const body = (await req.json()) as { text?: unknown };
    text = typeof body.text === "string" ? body.text.trim() : "";
  } catch {
    return fail("bad_input", 400, "Please describe your workload in a sentence or two.");
  }
  if (text.length < 10) return fail("bad_input", 400, "Please describe your workload in a sentence or two.");
  if (text.length > MAX_INTAKE_CHARS) {
    return fail("too_long", 413, `That is too long (max ${MAX_INTAKE_CHARS} characters). Shorten it or use the form below.`);
  }

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) return fail("disabled", 503, "AI intake is switched off right now. Use the form below, it works the same.");

  if (!(await rateLimit("intake", clientKey(req), 8, 3600))) {
    return fail("rate_limited", 429, "You have used the AI helper a lot this hour. Please fill in the form below instead.");
  }
  if (!(await reserveSpend(worstCaseCostUsd(text)))) {
    return fail("cap_reached", 503, "Our free AI budget for today is used up. The manual form below still works.");
  }

  let raw: string;
  try {
    raw = await callIntakeModel(text, apiKey);
  } catch {
    return fail("llm_failed", 502, "The AI helper timed out or failed. Please fill in the form below.");
  }
  const result = parseIntake(raw);
  if (!result.ok) {
    return fail(
      "invalid_output",
      422,
      result.reason === "empty"
        ? "We could not find an LLM workload in that text. Try adding a model, volume, or task, or use the form."
        : "The AI helper returned something we could not trust. Please fill in the form below.",
    );
  }
  return NextResponse.json({ ok: true, lines: result.lines });
}
