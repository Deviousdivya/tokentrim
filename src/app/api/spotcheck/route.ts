import { NextResponse } from "next/server";
import { clientKey, rateLimit, reserveSpend } from "@/lib/guard";
import { MODEL_BY_ID } from "@/lib/models";

export const runtime = "nodejs";
export const maxDuration = 40;

const MAX_PROMPT = 1500;
const MAX_OUT_TOKENS = 300;

/** Anthropic-only: one reviewer-supplied key can call these models. Other providers need their own keys (see README). */
const ANTHROPIC = new Set(["claude-opus-5-5", "claude-sonnet-5-5", "claude-haiku-5-5"]);

async function ask(modelId: string, prompt: string, key: string): Promise<string> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 20_000);
  try {
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      signal: ctrl.signal,
      headers: { "content-type": "application/json", "x-api-key": key, "anthropic-version": "2023-06-01" },
      body: JSON.stringify({ model: modelId, max_tokens: MAX_OUT_TOKENS, messages: [{ role: "user", content: prompt }] }),
    });
    if (!res.ok) throw new Error(String(res.status));
    const data = (await res.json()) as { content?: Array<{ type: string; text?: string }> };
    return data.content?.find((b) => b.type === "text")?.text ?? "";
  } finally {
    clearTimeout(timer);
  }
}

export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as { prompt?: string; currentId?: string; recommendedId?: string } | null;
  const prompt = body?.prompt?.trim() ?? "";
  if (prompt.length < 5) return NextResponse.json({ ok: false, message: "Paste a real prompt to compare." }, { status: 400 });
  if (prompt.length > MAX_PROMPT) return NextResponse.json({ ok: false, message: `Prompt too long (max ${MAX_PROMPT} characters).` }, { status: 413 });
  const { currentId = "", recommendedId = "" } = body ?? {};
  if (!MODEL_BY_ID[currentId] || !MODEL_BY_ID[recommendedId]) return NextResponse.json({ ok: false, message: "Unknown model." }, { status: 400 });
  if (!ANTHROPIC.has(currentId) || !ANTHROPIC.has(recommendedId)) {
    return NextResponse.json({ ok: false, message: "Live spot-check currently runs Anthropic models only (it needs one API key per provider)." }, { status: 422 });
  }
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return NextResponse.json({ ok: false, message: "Spot-check is switched off: no API key is configured on the server." }, { status: 503 });

  // Tight cap: 3 checks per IP per day, and each check reserves its worst-case cost (Opus-priced) from the shared daily budget.
  if (!(await rateLimit("spot", clientKey(req), 3, 86400))) {
    return NextResponse.json({ ok: false, message: "You have used today's 3 spot-checks." }, { status: 429 });
  }
  const worst = 2 * ((Math.ceil(prompt.length / 3) * 4 + MAX_OUT_TOKENS * 20) / 1_000_000);
  if (!(await reserveSpend(worst))) {
    return NextResponse.json({ ok: false, message: "Today's free AI budget is used up." }, { status: 503 });
  }
  try {
    const [current, recommended] = await Promise.all([ask(currentId, prompt, key), ask(recommendedId, prompt, key)]);
    return NextResponse.json({ ok: true, current, recommended });
  } catch {
    return NextResponse.json({ ok: false, message: "The comparison timed out or failed." }, { status: 502 });
  }
}
