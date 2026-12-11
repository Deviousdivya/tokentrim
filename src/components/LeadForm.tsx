"use client";

import { useState } from "react";

type Intent = "save" | "call" | "price_alert";

export default function LeadForm({
  reportId,
  verdict,
}: {
  reportId: string;
  verdict: "meterline" | "worthwhile" | "efficient";
}) {
  const [state, setState] = useState<"idle" | "busy" | "done" | "error">("idle");
  const [message, setMessage] = useState("");

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const intent = ((e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null)?.value as Intent;
    setState("busy");
    try {
      const res = await fetch("/api/lead", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          email: form.get("email"),
          company: form.get("company"),
          role: form.get("role"),
          spendBand: form.get("spendBand") ?? "",
          website: form.get("website") ?? "",
          reportId,
          intent: intent ?? "save",
        }),
      });
      const data = (await res.json()) as { ok: boolean; message?: string; emailed?: boolean };
      if (!data.ok) {
        setState("error");
        setMessage(data.message ?? "Something went wrong.");
        return;
      }
      setState("done");
      setMessage(
        intent === "call"
          ? "Thanks! Meterline will email you within one business day to book a call."
          : intent === "price_alert"
            ? "Done. We will email you when prices change for your stack."
            : data.emailed
              ? "Saved. Check your inbox for the link."
              : "Saved. Bookmark this page: the link above is your report.",
      );
    } catch {
      setState("error");
      setMessage("Network error. Please try again.");
    }
  }

  if (state === "done") return <div className="msg" role="status">{message}</div>;

  const alertOnly = verdict === "efficient";
  return (
    <form onSubmit={submit}>
      <div className="grid">
        <div>
          <label htmlFor="lead-email">Email</label>
          <input id="lead-email" name="email" type="email" required autoComplete="email" />
        </div>
        <div>
          <label htmlFor="lead-company">Company (optional)</label>
          <input id="lead-company" name="company" autoComplete="organization" maxLength={120} />
        </div>
        <div>
          <label htmlFor="lead-role">Role (optional)</label>
          <input id="lead-role" name="role" maxLength={120} />
        </div>
        <div>
          <label htmlFor="lead-spend">Monthly LLM spend (optional)</label>
          <select id="lead-spend" name="spendBand" defaultValue="">
            <option value="">Prefer not to say</option>
            <option value="<1k">Under $1k</option>
            <option value="1k-5k">$1k to $5k</option>
            <option value="5k-25k">$5k to $25k</option>
            <option value="25k-100k">$25k to $100k</option>
            <option value="100k+">$100k+</option>
          </select>
        </div>
      </div>
      {/* honeypot: hidden from people, bots fill it */}
      <div style={{ position: "absolute", left: -9999 }} aria-hidden="true">
        <label htmlFor="lead-website">Website</label>
        <input id="lead-website" name="website" tabIndex={-1} autoComplete="off" />
      </div>
      <div className="row" style={{ marginTop: 14 }} aria-live="polite">
        {alertOnly ? (
          <button className="btn" name="intent" value="price_alert" disabled={state === "busy"}>
            Tell me when prices drop for my stack
          </button>
        ) : (
          <>
            <button className="btn ghost" name="intent" value="save" disabled={state === "busy"}>Email me this report</button>
            {verdict === "meterline" && (
              <button className="btn" name="intent" value="call" disabled={state === "busy"}>Talk to Meterline about capturing this</button>
            )}
          </>
        )}
        {state === "error" && <span className="msg err" role="alert">{message}</span>}
      </div>
    </form>
  );
}
