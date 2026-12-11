import { ImageResponse } from "next/og";
import { evaluateWorkload } from "./engine";
import { usd } from "./format";
import { MODEL_BY_ID } from "./models";
import { getWorkload } from "./store";

/** Dynamic 1200x630 share card: the savings figure is the hero. No email or company ever reaches this. */
export async function renderOg(id: string) {
  const w = await getWorkload(id);
  const r = w ? evaluateWorkload(w) : null;
  const efficient = r?.verdict === "efficient";
  const models = r
    ? [...new Set(r.lines.map((l) => MODEL_BY_ID[l.currentModelId].name))].slice(0, 3).join(" · ")
    : "";
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 64,
          background: "linear-gradient(135deg,#0a0f1c,#0f3d31)",
          color: "#eef2ff",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", fontSize: 36, fontWeight: 800 }}>
          Token<span style={{ color: "#34d399" }}>Trim</span>
        </div>
        {r ? (
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ fontSize: 34, color: "#a9b4d0" }}>
              {efficient ? "This LLM setup is already efficient" : "Potential LLM savings"}
            </div>
            <div style={{ fontSize: 150, fontWeight: 800, color: "#34d399", lineHeight: 1.05 }}>
              {efficient ? usd(r.currentMonthly) + "/mo" : usd(r.annualSavings, true) + "/yr"}
            </div>
            <div style={{ fontSize: 34, marginTop: 10 }}>
              {`${usd(r.currentMonthly)}/mo → ${usd(r.optimisedMonthly)}/mo${efficient ? "" : ` (-${Math.round(r.savingsPercent)}%)`}`}
            </div>
            <div style={{ fontSize: 26, color: "#a9b4d0", marginTop: 12 }}>{models}</div>
          </div>
        ) : (
          <div style={{ fontSize: 72, fontWeight: 800 }}>How much of your LLM bill is waste?</div>
        )}
        <div style={{ fontSize: 28, color: "#a9b4d0" }}>Free LLM cost check · find yours in 60 seconds</div>
      </div>
    ),
    { width: 1200, height: 630 },
  );
}
