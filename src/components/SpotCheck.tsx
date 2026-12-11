"use client";

import { useState } from "react";

export default function SpotCheck({ currentId, recommendedId, currentName, recommendedName }: { currentId: string; recommendedId: string; currentName: string; recommendedName: string }) {
  const [prompt, setPrompt] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const [out, setOut] = useState<{ current: string; recommended: string } | null>(null);

  async function run() {
    setBusy(true); setMsg(""); setOut(null);
    try {
      const res = await fetch("/api/spotcheck", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ prompt, currentId, recommendedId }) });
      const d = (await res.json()) as { ok: boolean; message?: string; current?: string; recommended?: string };
      if (d.ok) setOut({ current: d.current ?? "", recommended: d.recommended ?? "" });
      else setMsg(d.message ?? "Failed.");
    } catch { setMsg("Network error."); }
    setBusy(false);
  }

  return (
    <details>
      <summary>Spot-check with one real prompt</summary>
      <label htmlFor={`sc-${currentId}-${recommendedId}`}>Paste one prompt (max 1,500 characters; 3 checks per day)</label>
      <textarea id={`sc-${currentId}-${recommendedId}`} value={prompt} maxLength={1500} onChange={(e) => setPrompt(e.target.value)} />
      <div className="row" style={{ marginTop: 8 }}>
        <button type="button" className="btn ghost" disabled={busy || prompt.trim().length < 5} onClick={run}>{busy ? "Asking both models…" : "Compare answers"}</button>
      </div>
      <div aria-live="polite">
        {msg && <div className="msg warn">{msg}</div>}
        {out && (
          <div className="grid" style={{ marginTop: 10 }}>
            <div className="line-card"><strong>{currentName} (current)</strong><p style={{ whiteSpace: "pre-wrap" }}>{out.current}</p></div>
            <div className="line-card"><strong>{recommendedName} (recommended)</strong><p style={{ whiteSpace: "pre-wrap" }}>{out.recommended}</p></div>
          </div>
        )}
      </div>
    </details>
  );
}
