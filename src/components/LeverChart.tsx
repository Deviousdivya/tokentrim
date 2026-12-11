import { usd } from "@/lib/format";
import { LEVER_KEYS, type LeverKey, type LeverSavings } from "@/lib/engine";

const META: Record<LeverKey, { label: string; color: string }> = {
  downgrade: { label: "Model downgrade", color: "#34d399" },
  routing: { label: "Routing", color: "#60a5fa" },
  caching: { label: "Prompt caching", color: "#a78bfa" },
  batch: { label: "Batch pricing", color: "#fbbf24" },
  committed: { label: "Meterline committed", color: "#f472b6" },
};

export default function LeverChart({ levers }: { levers: LeverSavings }) {
  const max = Math.max(...LEVER_KEYS.map((k) => levers[k]), 1);
  return (
    <figure style={{ margin: 0 }}>
      <div role="img" aria-label={`Monthly savings by lever: ${LEVER_KEYS.map((k) => `${META[k].label} ${usd(levers[k])}`).join(", ")}`}>
        {LEVER_KEYS.map((k) => (
          <div className="bar-row" key={k} aria-hidden="true">
            <span>{META[k].label}</span>
            <div className="bar-track">
              <div className="bar-fill" style={{ width: `${(levers[k] / max) * 100}%`, background: META[k].color }} />
            </div>
            <strong style={{ textAlign: "right" }}>{usd(levers[k])}</strong>
          </div>
        ))}
      </div>
      <figcaption className="muted">
        Monthly savings per lever, applied in this order so nothing is counted twice: downgrade → routing → caching → batch → committed.
      </figcaption>
    </figure>
  );
}
