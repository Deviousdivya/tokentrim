"use client";

import { useMemo, useState } from "react";
import { evaluateLine } from "@/lib/engine";
import { usd } from "@/lib/format";
import { MODELS } from "@/lib/models";
import { TASKS, TASK_LABELS, type Task } from "@/lib/types";

export default function EmbedCalc() {
  const [modelId, setModelId] = useState("gpt-6.2-astra");
  const [task, setTask] = useState<Task>("classification");
  const [requests, setRequests] = useState(100000);
  const [input, setInput] = useState(1000);
  const [output, setOutput] = useState(100);
  const r = useMemo(
    () => evaluateLine({ label: "", modelId, requestsPerMonth: Math.max(0, requests || 0), inputTokens: Math.max(1, input || 1), outputTokens: Math.max(0, output || 0), task, quality: "good_enough", prefixPercent: 0, batchPercent: 0 }),
    [modelId, task, requests, input, output],
  );
  const base = typeof window === "undefined" ? "" : window.location.origin;
  return (
    <div className="wrap" style={{ padding: "12px 12px 16px" }}>
      <strong>Token<span style={{ color: "var(--accent)" }}>Trim</span> quick check</strong>
      <div className="grid" style={{ marginTop: 10 }}>
        <div><label htmlFor="e-m">Your model</label><select id="e-m" value={modelId} onChange={(e) => setModelId(e.target.value)}>{MODELS.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}</select></div>
        <div><label htmlFor="e-t">Task</label><select id="e-t" value={task} onChange={(e) => setTask(e.target.value as Task)}>{TASKS.map((t) => <option key={t} value={t}>{TASK_LABELS[t]}</option>)}</select></div>
        <div><label htmlFor="e-r">Requests / month</label><input id="e-r" type="number" min={0} value={requests} onChange={(e) => setRequests(Number(e.target.value))} /></div>
        <div><label htmlFor="e-i">Input tokens</label><input id="e-i" type="number" min={1} value={input} onChange={(e) => setInput(Number(e.target.value))} /></div>
        <div><label htmlFor="e-o">Output tokens</label><input id="e-o" type="number" min={0} value={output} onChange={(e) => setOutput(Number(e.target.value))} /></div>
      </div>
      <p aria-live="polite"><strong>{usd(r.currentCost)}/mo today</strong> → <strong style={{ color: "var(--accent)" }}>{usd(r.optimisedCost)}/mo</strong> possible (saves {usd(r.totalSavings * 12)}/yr)</p>
      <a className="btn" href={`${base}/`} target="_blank" rel="noopener noreferrer">Get the full report →</a>
    </div>
  );
}
