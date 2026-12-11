import { z } from "zod";

export const TASKS = [
  "chat",
  "classification",
  "summarisation",
  "code",
  "rag",
  "agentic",
] as const;
export type Task = (typeof TASKS)[number];

export const TASK_LABELS: Record<Task, string> = {
  chat: "Chat",
  classification: "Classification / extraction",
  summarisation: "Summarisation",
  code: "Code generation",
  rag: "RAG / Q&A",
  agentic: "Agentic / multi-step",
};

export const QUALITIES = ["frontier", "good_enough", "cheapest"] as const;
export type Quality = (typeof QUALITIES)[number];

export const QUALITY_LABELS: Record<Quality, string> = {
  frontier: "Must stay frontier",
  good_enough: "Good enough is fine",
  cheapest: "Cheapest that works",
};

export const MAX_LINES = 8;

export const lineSchema = z.object({
  label: z.string().trim().max(60).default(""),
  modelId: z.string().min(1).max(80),
  requestsPerMonth: z.number().int().min(0).max(5_000_000_000),
  inputTokens: z.number().int().min(1).max(2_000_000),
  outputTokens: z.number().int().min(0).max(500_000),
  task: z.enum(TASKS),
  quality: z.enum(QUALITIES),
  /** percent (0-100) of input tokens that are an identical repeated prefix */
  prefixPercent: z.number().min(0).max(100),
  /** percent (0-100) of requests that can wait up to 24h */
  batchPercent: z.number().min(0).max(100),
});
export type WorkloadLine = z.infer<typeof lineSchema>;

export const workloadSchema = z.object({
  lines: z.array(lineSchema).min(1).max(MAX_LINES),
});
export type Workload = z.infer<typeof workloadSchema>;

export const leadSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(200),
  company: z.string().trim().max(120).optional().default(""),
  role: z.string().trim().max(120).optional().default(""),
  spendBand: z
    .enum(["<1k", "1k-5k", "5k-25k", "25k-100k", "100k+", ""])
    .optional()
    .default(""),
  reportId: z.string().min(3).max(4000),
  intent: z.enum(["save", "call", "price_alert"]),
  /** honeypot: real users never fill this */
  website: z.string().max(0).optional().default(""),
});
export type Lead = z.infer<typeof leadSchema>;
