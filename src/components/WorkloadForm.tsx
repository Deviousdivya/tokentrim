"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { MODELS, PROVIDERS } from "@/lib/models";
import { MAX_CSV_BYTES, parseUsageCsv } from "@/lib/csv";
import type { IntakeField } from "@/lib/intake";
import {
  MAX_LINES,
  QUALITIES,
  QUALITY_LABELS,
  TASKS,
  TASK_LABELS,
  type Quality,
  type Task,
  type WorkloadLine,
} from "@/lib/types";

interface FormLine extends WorkloadLine {
  key: string;
  inferred: IntakeField[];
}

const STORAGE_KEY = "tokentrim:v1";
const MAX_INTAKE_CHARS = 1500;

let counter = 0;
const newLine = (): FormLine => ({
  key: `l${Date.now()}-${counter++}`,
  label: "",
  modelId: "gpt-6.2-astra",
  requestsPerMonth: 50000,
  inputTokens: 1500,
  outputTokens: 300,
  task: "chat",
  quality: "good_enough",
  prefixPercent: 0,
  batchPercent: 0,
  inferred: [],
});

const EXAMPLE =
  "We run a support bot on GPT-4-class models, about 40k chats a month, long system prompt, and a nightly job that tags 200k tickets.";

export default function WorkloadForm() {
  const router = useRouter();
  const [lines, setLines] = useState<FormLine[]>([newLine()]);
  const [text, setText] = useState("");
  const [intakeBusy, setIntakeBusy] = useState(false);
  const [notice, setNotice] = useState<{ kind: "ok" | "warn" | "err"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [loaded, setLoaded] = useState(false);

  // Restore form state after a reload. Reading localStorage must happen after hydration to avoid a server/client mismatch.
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null") as
        | { lines?: FormLine[]; text?: string }
        | null;
      if (saved?.lines?.length) setLines(saved.lines.map((l) => ({ ...l, inferred: l.inferred ?? [] })));
      if (saved?.text) setText(saved.text);
    } catch {
      /* ignore corrupt storage */
    }
    setLoaded(true);
  }, []);
  /* eslint-enable react-hooks/set-state-in-effect */

  useEffect(() => {
    if (loaded) localStorage.setItem(STORAGE_KEY, JSON.stringify({ lines, text }));
  }, [lines, text, loaded]);

  function update<K extends keyof WorkloadLine>(key: string, field: K, value: WorkloadLine[K]) {
    setLines((ls) =>
      ls.map((l) =>
        l.key === key ? { ...l, [field]: value, inferred: l.inferred.filter((f) => f !== field) } : l,
      ),
    );
  }

  async function runIntake() {
    setNotice(null);
    setIntakeBusy(true);
    try {
      const res = await fetch("/api/intake", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ text }),
      });
      const data = (await res.json()) as {
        ok: boolean;
        message?: string;
        lines?: Array<WorkloadLine & { inferred: IntakeField[] }>;
      };
      if (!data.ok || !data.lines) {
        setNotice({ kind: "warn", text: data.message ?? "The AI helper is unavailable. Please use the form below." });
        return;
      }
      setLines(data.lines.map((l) => ({ ...l, key: newLine().key })));
      setNotice({
        kind: "ok",
        text: "Here is what we understood. Values marked “inferred” are our defaults, not something you said. Please review and edit, then calculate.",
      });
    } catch {
      setNotice({ kind: "warn", text: "Could not reach the AI helper. Please use the form below." });
    } finally {
      setIntakeBusy(false);
    }
  }

  async function importCsv(file: File | undefined) {
    if (!file) return;
    setNotice(null);
    if (file.size > MAX_CSV_BYTES) {
      setNotice({ kind: "warn", text: "That file is too large (max 1 MB)." });
      return;
    }
    const result = parseUsageCsv(await file.text());
    if (!result.ok) {
      setNotice({ kind: "warn", text: result.message });
      return;
    }
    setLines(result.lines.map((l) => ({ ...l, key: newLine().key })));
    setNotice({ kind: "ok", text: "Imported from your usage file, assuming it covers one month. Task, quality, caching and batch shares are our defaults (marked inferred): please review them." });
  }

  async function calculate(e: React.FormEvent) {
    e.preventDefault();
    setNotice(null);
    setBusy(true);
    try {
      const payload = {
        lines: lines.map(({ key: _k, inferred: _i, ...rest }) => {
          void _k;
          void _i;
          return rest;
        }),
      };
      const res = await fetch("/api/report", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { ok: boolean; id?: string; message?: string };
      if (!data.ok || !data.id) {
        setNotice({ kind: "err", text: data.message ?? "Something went wrong. Please check the numbers." });
        setBusy(false);
        return;
      }
      router.push(`/r/${data.id}`);
    } catch {
      setNotice({ kind: "err", text: "Network error. Please try again." });
      setBusy(false);
    }
  }

  const tag = (l: FormLine, f: IntakeField) =>
    l.inferred.includes(f) ? <span className="tag">inferred</span> : null;

  return (
    <>
      <section className="card" aria-labelledby="intake-h">
        <h2 id="intake-h">1. Describe it in your own words <span className="muted">(optional, AI-assisted)</span></h2>
        <label htmlFor="intake">What do you run on LLM APIs?</label>
        <textarea
          id="intake"
          value={text}
          maxLength={MAX_INTAKE_CHARS}
          onChange={(e) => setText(e.target.value)}
          placeholder={EXAMPLE}
        />
        <div className="row" style={{ marginTop: 10 }}>
          <button type="button" className="btn" disabled={intakeBusy || text.trim().length < 10} onClick={runIntake}>
            {intakeBusy ? "Reading…" : "Fill the form for me"}
          </button>
          <button type="button" className="btn ghost" onClick={() => setText(EXAMPLE)}>
            Use an example
          </button>
          <span className="muted">{text.length}/{MAX_INTAKE_CHARS}. We never calculate from the AI’s guess: you review everything first.</span>
        </div>
        <div style={{ marginTop: 12 }}>
          <label htmlFor="csv">Or import a usage CSV exported from the OpenAI or Anthropic console (read in your browser, never uploaded)</label>
          <input id="csv" type="file" accept=".csv,text/csv" onChange={(e) => importCsv(e.target.files?.[0])} />
        </div>
        <div aria-live="polite">
          {notice && <div className={`msg ${notice.kind === "ok" ? "" : notice.kind}`}>{notice.text}</div>}
        </div>
      </section>

      <form onSubmit={calculate} aria-labelledby="form-h">
        <section className="card">
          <h2 id="form-h">2. Your workload</h2>
          {lines.map((l, i) => (
            <fieldset key={l.key} className={`line-card ${l.inferred.length ? "inferred-line" : ""}`} style={{ border: undefined }}>
              <legend className="muted">Line {i + 1}{l.label ? `: ${l.label}` : ""}</legend>
              <div className="grid">
                <div>
                  <label htmlFor={`label-${l.key}`}>Name (optional)</label>
                  <input id={`label-${l.key}`} value={l.label} maxLength={60} onChange={(e) => update(l.key, "label", e.target.value)} />
                </div>
                <div>
                  <label htmlFor={`model-${l.key}`}>Current model{tag(l, "modelId")}</label>
                  <select id={`model-${l.key}`} value={l.modelId} onChange={(e) => update(l.key, "modelId", e.target.value)}>
                    {PROVIDERS.map((p) => (
                      <optgroup key={p} label={p}>
                        {MODELS.filter((m) => m.provider === p).map((m) => (
                          <option key={m.id} value={m.id}>{m.name}</option>
                        ))}
                      </optgroup>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor={`task-${l.key}`}>Task</label>
                  <select id={`task-${l.key}`} value={l.task} onChange={(e) => update(l.key, "task", e.target.value as Task)}>
                    {TASKS.map((t) => <option key={t} value={t}>{TASK_LABELS[t]}</option>)}
                  </select>
                </div>
                <div>
                  <label htmlFor={`q-${l.key}`}>Quality needed{tag(l, "quality")}</label>
                  <select id={`q-${l.key}`} value={l.quality} onChange={(e) => update(l.key, "quality", e.target.value as Quality)}>
                    {QUALITIES.map((q) => <option key={q} value={q}>{QUALITY_LABELS[q]}</option>)}
                  </select>
                </div>
                <NumberField id={`req-${l.key}`} label="Requests / month" tag={tag(l, "requestsPerMonth")} value={l.requestsPerMonth} min={0} max={5_000_000_000} onChange={(v) => update(l.key, "requestsPerMonth", v)} />
                <NumberField id={`in-${l.key}`} label="Avg input tokens" tag={tag(l, "inputTokens")} value={l.inputTokens} min={1} max={2_000_000} onChange={(v) => update(l.key, "inputTokens", v)} />
                <NumberField id={`out-${l.key}`} label="Avg output tokens" tag={tag(l, "outputTokens")} value={l.outputTokens} min={0} max={500_000} onChange={(v) => update(l.key, "outputTokens", v)} />
                <NumberField id={`pre-${l.key}`} label="% of input that is a repeated prefix" tag={tag(l, "prefixPercent")} value={l.prefixPercent} min={0} max={100} onChange={(v) => update(l.key, "prefixPercent", v)} />
                <NumberField id={`bat-${l.key}`} label="% of requests that can wait 24h" tag={tag(l, "batchPercent")} value={l.batchPercent} min={0} max={100} onChange={(v) => update(l.key, "batchPercent", v)} />
              </div>
              {lines.length > 1 && (
                <button type="button" className="btn ghost" style={{ marginTop: 12 }} onClick={() => setLines((ls) => ls.filter((x) => x.key !== l.key))}>
                  Remove line {i + 1}
                </button>
              )}
            </fieldset>
          ))}
          <div className="row">
            {lines.length < MAX_LINES && (
              <button type="button" className="btn ghost" onClick={() => setLines((ls) => [...ls, newLine()])}>
                + Add another workload
              </button>
            )}
            <button type="submit" className="btn" disabled={busy}>
              {busy ? "Calculating…" : "Show my savings →"}
            </button>
          </div>
          <p className="muted">Your inputs stay in this browser until you calculate. No email needed to see results.</p>
        </section>
      </form>
    </>
  );
}

function NumberField(props: {
  id: string;
  label: string;
  tag: React.ReactNode;
  value: number;
  min: number;
  max: number;
  onChange: (v: number) => void;
}) {
  return (
    <div>
      <label htmlFor={props.id}>{props.label}{props.tag}</label>
      <input
        id={props.id}
        type="number"
        inputMode="numeric"
        min={props.min}
        max={props.max}
        required
        value={Number.isFinite(props.value) ? props.value : ""}
        onChange={(e) => props.onChange(e.target.value === "" ? NaN : Math.round(Number(e.target.value)))}
      />
    </div>
  );
}
