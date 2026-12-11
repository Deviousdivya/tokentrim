import type { Task } from "./types";

export type SizeTier = "flagship" | "mid" | "small";

export interface Model {
  id: string;
  provider: string;
  name: string;
  size: SizeTier;
  /** USD per 1M tokens */
  input: number;
  output: number;
  /** USD per 1M cached input tokens read; null = provider has no prompt caching for this model */
  cacheRead: number | null;
  /** USD per 1M tokens to write the cache (only Anthropic charges a premium); null = same as input */
  cacheWrite: number | null;
  /** multiplier applied to all token prices for batch (24h) jobs; null = no batch API */
  batchFactor: number | null;
  /** highest quality tier this model should be credited with, regardless of size (see MODEL_TIERS.md) */
  tierCap: 1 | 2 | 3;
  /** true when the price could not be confirmed on the official page; shown in the UI */
  unverified?: boolean;
  note?: string;
}

/**
 * Prices: see PRICING_SOURCES.md for the URL and check date of every row.
 * USD per 1M tokens.
 */
export const MODELS: Model[] = [
  // OpenAI
  { id: "gpt-6.2-astra", provider: "OpenAI", name: "GPT-6.2 Astra", size: "flagship", input: 8, output: 40, cacheRead: 0.4, cacheWrite: null, batchFactor: 0.5, tierCap: 3 },
  { id: "gpt-6.2-sol", provider: "OpenAI", name: "GPT-6.2 Sol", size: "mid", input: 2, output: 10, cacheRead: 0.1, cacheWrite: null, batchFactor: 0.5, tierCap: 3 },
  { id: "gpt-6-luna", provider: "OpenAI", name: "GPT-6 Luna", size: "small", input: 0.1, output: 0.5, cacheRead: 0.01, cacheWrite: null, batchFactor: 0.5, tierCap: 3 },
  // Anthropic
  { id: "claude-opus-5-5", provider: "Anthropic", name: "Claude Opus 5.5", size: "flagship", input: 4, output: 20, cacheRead: 0.2, cacheWrite: 5, batchFactor: 0.5, tierCap: 3 },
  { id: "claude-sonnet-5-5", provider: "Anthropic", name: "Claude Sonnet 5.5", size: "mid", input: 2, output: 10, cacheRead: 0.1, cacheWrite: 2.5, batchFactor: 0.5, tierCap: 3 },
  { id: "claude-haiku-5-5", provider: "Anthropic", name: "Claude Haiku 5.5", size: "small", input: 0.1, output: 0.5, cacheRead: 0.01, cacheWrite: 0.125, batchFactor: 0.5, tierCap: 3, note: "Price shown is for prompts up to 100k tokens." },
  // Google
  { id: "gemini-4-carbon", provider: "Google", name: "Gemini 4 Carbon", size: "flagship", input: 4, output: 20, cacheRead: 0.2, cacheWrite: null, batchFactor: 0.5, tierCap: 3 },
  { id: "gemini-3.8-flash", provider: "Google", name: "Gemini 3.8 Flash", size: "mid", input: 0.75, output: 3.75, cacheRead: 0.075, cacheWrite: null, batchFactor: 0.5, tierCap: 3, note: "Listed price doubles on 1 Jan 2027." },
  { id: "gemini-3.5-flash-lite", provider: "Google", name: "Gemini 3.5 Flash-Lite", size: "small", input: 0.3, output: 2.5, cacheRead: 0.03, cacheWrite: null, batchFactor: 0.5, tierCap: 3, unverified: true, note: "Price read from a summarised part of the pricing page; re-check." },
  // Mistral (no Mistral Medium row exists on the pricing page; Small fills the mid slot)
  { id: "mistral-large-4", provider: "Mistral", name: "Mistral Large 4", size: "flagship", input: 0.7, output: 2.1, cacheRead: 0.07, cacheWrite: null, batchFactor: 0.5, tierCap: 2 },
  { id: "mistral-small-4", provider: "Mistral", name: "Mistral Small 4", size: "mid", input: 0.15, output: 0.6, cacheRead: null, cacheWrite: null, batchFactor: 0.5, tierCap: 2 },
  { id: "ministral-3-3b", provider: "Mistral", name: "Ministral 3 3B", size: "small", input: 0.1, output: 0.1, cacheRead: null, cacheWrite: null, batchFactor: 0.5, tierCap: 2 },
  // DeepSeek (peak-hour prices, the conservative choice; off-peak is half)
  { id: "deepseek-v4-pro", provider: "DeepSeek", name: "DeepSeek V4 Pro", size: "flagship", input: 1.32, output: 3.96, cacheRead: 0.044, cacheWrite: null, batchFactor: null, tierCap: 3 },
  { id: "deepseek-flash", provider: "DeepSeek", name: "DeepSeek V4.1 Flash", size: "mid", input: 0.3, output: 1.2, cacheRead: 0.006, cacheWrite: null, batchFactor: null, tierCap: 2 },
  // Open-weight, hosted on Groq. Prices NOT confirmed: Groq's docs list "contact sales".
  { id: "llama-4-maverick", provider: "Llama (Groq)", name: "Llama 4 Maverick", size: "flagship", input: 0.2, output: 0.6, cacheRead: null, cacheWrite: null, batchFactor: null, tierCap: 2, unverified: true },
  { id: "llama-3.3-70b", provider: "Llama (Groq)", name: "Llama 3.3 70B", size: "mid", input: 0.59, output: 0.79, cacheRead: null, cacheWrite: null, batchFactor: null, tierCap: 2, unverified: true },
  { id: "llama-3.1-8b", provider: "Llama (Groq)", name: "Llama 3.1 8B", size: "small", input: 0.05, output: 0.08, cacheRead: null, cacheWrite: null, batchFactor: null, tierCap: 2, unverified: true },
];

export const MODEL_BY_ID: Record<string, Model> = Object.fromEntries(
  MODELS.map((m) => [m.id, m]),
);

export const PROVIDERS = [...new Set(MODELS.map((m) => m.provider))];

/** Quality tier 0-3 by [task][size]. 3 = frontier, 2 = strong, 1 = basic, 0 = not recommended. See MODEL_TIERS.md. */
export const TASK_TIERS: Record<Task, Record<SizeTier, 0 | 1 | 2 | 3>> = {
  classification: { flagship: 3, mid: 3, small: 2 },
  summarisation: { flagship: 3, mid: 2, small: 2 },
  chat: { flagship: 3, mid: 2, small: 1 },
  rag: { flagship: 3, mid: 2, small: 1 },
  code: { flagship: 3, mid: 2, small: 1 },
  agentic: { flagship: 3, mid: 2, small: 0 },
};

export function qualityTier(model: Model, task: Task): 0 | 1 | 2 | 3 {
  return Math.min(TASK_TIERS[task][model.size], model.tierCap) as 0 | 1 | 2 | 3;
}

export const TIER_NAMES = ["Not recommended", "Basic", "Strong", "Frontier"] as const;

/** Minimum tier required per quality requirement. */
export const REQUIRED_TIER = { frontier: 3, good_enough: 2, cheapest: 1 } as const;

/** Map free text from the intake LLM onto a known model id (deterministic, no AI). */
export function resolveModelHint(hint: string | null | undefined): { id: string; matched: boolean } {
  const h = (hint ?? "").toLowerCase();
  const direct = MODELS.find((m) => h.includes(m.id) || h.includes(m.name.toLowerCase()));
  if (direct) return { id: direct.id, matched: true };
  const rules: Array<[RegExp, string]> = [
    [/gpt-?4o?-?mini|gpt-?3\.?5|gpt.*(mini|nano)/, "gpt-6-luna"],
    [/gpt-?4|gpt-?5|openai|chatgpt|o1|o3/, "gpt-6.2-astra"],
    [/haiku/, "claude-haiku-5-5"],
    [/sonnet/, "claude-sonnet-5-5"],
    [/opus|claude|anthropic/, "claude-opus-5-5"],
    [/flash-?lite/, "gemini-3.5-flash-lite"],
    [/flash/, "gemini-3.8-flash"],
    [/gemini|google|palm/, "gemini-4-carbon"],
    [/ministral/, "ministral-3-3b"],
    [/small/, "mistral-small-4"],
    [/mistral|mixtral/, "mistral-large-4"],
    [/deepseek.*(flash|chat)|deepseek-?v3/, "deepseek-flash"],
    [/deepseek/, "deepseek-v4-pro"],
    [/8b/, "llama-3.1-8b"],
    [/70b/, "llama-3.3-70b"],
    [/llama|groq|together|open.?weight/, "llama-4-maverick"],
  ];
  for (const [re, id] of rules) if (re.test(h)) return { id, matched: true };
  return { id: "gpt-6.2-astra", matched: false };
}
