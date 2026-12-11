import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import CopyLink from "@/components/CopyLink";
import LeadForm from "@/components/LeadForm";
import LeverChart from "@/components/LeverChart";
import SpotCheck from "@/components/SpotCheck";
import { evaluateWorkload, ASSUMPTIONS } from "@/lib/engine";
import { usd, num } from "@/lib/format";
import { MODEL_BY_ID } from "@/lib/models";
import { SITE_NAME, siteUrl } from "@/lib/site";
import { getWorkload } from "@/lib/store";
import { QUALITY_LABELS, TASK_LABELS } from "@/lib/types";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const w = await getWorkload(id);
  if (!w) return { title: "Report not found" };
  const r = evaluateWorkload(w);
  const title =
    r.verdict === "efficient"
      ? `This LLM setup is already efficient | ${SITE_NAME}`
      : `Save ${usd(r.annualSavings)}/yr on LLM costs | ${SITE_NAME}`;
  const description = `Current ${usd(r.currentMonthly)}/mo → optimised ${usd(r.optimisedMonthly)}/mo. See which model, caching, batching and routing changes get there.`;
  return {
    title,
    description,
    alternates: { canonical: `${siteUrl()}/r/${id}` },
    openGraph: { title, description, url: `${siteUrl()}/r/${id}`, type: "article" },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default async function ReportPage({ params }: Props) {
  const { id } = await params;
  const workload = await getWorkload(id);
  if (!workload) notFound();
  const r = evaluateWorkload(workload);
  const tweet =
    r.verdict === "efficient"
      ? "My LLM stack is already efficient according to TokenTrim. Check yours:"
      : `TokenTrim says I can cut my LLM bill by ${usd(r.annualSavings)}/yr (${Math.round(r.savingsPercent)}%). Check yours:`;

  return (
    <>
      <section className="hero">
        <p className="muted">Your LLM cost report</p>
        <h1 style={{ maxWidth: "20ch" }}>
          {r.verdict === "efficient" ? "Your setup is already efficient." : `You could save ${usd(r.annualSavings)} a year.`}
        </h1>
      </section>

      <div className="big-numbers">
        <div className="stat"><div className="k">Current monthly spend</div><div className="v">{usd(r.currentMonthly)}</div></div>
        <div className="stat"><div className="k">Optimised monthly spend</div><div className="v">{usd(r.optimisedMonthly)}</div></div>
        <div className="stat hero-stat">
          <div className="k">Annual savings ({Math.round(r.savingsPercent)}%)</div>
          <div className="v">{usd(r.annualSavings)}</div>
        </div>
      </div>

      {r.verdict === "meterline" && (
        <section className="cta-box" aria-labelledby="mt-h">
          <h2 id="mt-h">{usd(r.monthlySavings)}/month is worth capturing properly</h2>
          <p>
            Model swaps and caching are on you. Meterline’s routing gateway applies them per request, and committed capacity
            takes {ASSUMPTIONS.committedDiscount * 100}% off list price on top. Leave your email below and we’ll walk through this report with you.
          </p>
        </section>
      )}
      {r.verdict === "efficient" && (
        <div className="msg">
          <strong>Honest take:</strong> we found under $50/month of savings. Your setup is already sensible, and we would rather say so than invent savings.
          Prices move often, so you can ask to be told when they change for your stack.
        </div>
      )}

      <section className="card" aria-labelledby="lev-h">
        <h2 id="lev-h">Where the savings come from</h2>
        <LeverChart levers={r.levers} />
      </section>

      <section aria-labelledby="lines-h">
        <h2 id="lines-h">Line by line</h2>
        {r.lines.map((l, i) => {
          const cur = MODEL_BY_ID[l.currentModelId];
          const rec = MODEL_BY_ID[l.recommendedModelId];
          const routed = l.routedToModelId ? MODEL_BY_ID[l.routedToModelId] : null;
          return (
            <article className="card" key={i}>
              <h3 style={{ margin: "0 0 4px" }}>{l.line.label || `Workload ${i + 1}`}</h3>
              <p className="muted" style={{ margin: 0 }}>
                {TASK_LABELS[l.line.task]} · {QUALITY_LABELS[l.line.quality]} · {num(l.line.requestsPerMonth)} req/mo ·{" "}
                {num(l.line.inputTokens)} in / {num(l.line.outputTokens)} out tokens
              </p>
              <div className="flow">
                <span className="pill">{cur.name} · {usd(l.currentCost)}/mo</span>
                <span className="arrow" aria-label="becomes">→</span>
                <span className="pill">
                  {rec.name}
                  {routed ? ` + ${Math.round(l.routedShare * 100)}% routed to ${routed.name}` : ""} · {usd(l.optimisedCost)}/mo
                </span>
                <strong style={{ color: "var(--accent)" }}>saves {usd(l.totalSavings)}/mo</strong>
              </div>
              <p>{l.reason}</p>
              {l.warnings.map((w) => <div className="msg warn" key={w}>{w}</div>)}
              {(cur.unverified || rec.unverified) && (
                <div className="msg warn">One of these prices could not be confirmed on the provider’s official page. Treat this line as approximate.</div>
              )}
              {l.recommendedModelId !== l.currentModelId && (
                <SpotCheck currentId={cur.id} recommendedId={rec.id} currentName={cur.name} recommendedName={rec.name} />
              )}
              <div className="scroll">
                <table>
                  <caption className="muted" style={{ textAlign: "left", padding: "6px 0" }}>Top options for this line (with caching + batching, before Meterline’s discount)</caption>
                  <thead><tr><th>Model</th><th>Monthly</th><th>Quality tier</th><th>Trade-off</th></tr></thead>
                  <tbody>
                    {l.options.map((o) => (
                      <tr key={o.modelId}>
                        <td>{MODEL_BY_ID[o.modelId].name}{o.isCurrent && <span className="tag ok">current</span>}</td>
                        <td>{usd(o.monthlyCost)}</td>
                        <td>{o.tierName}</td>
                        <td>{o.tradeoff}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </article>
          );
        })}
      </section>

      <section className="card" aria-labelledby="save-h">
        <h2 id="save-h">{r.verdict === "efficient" ? "Get notified when prices change" : "Save this report"}</h2>
        <LeadForm reportId={id} verdict={r.verdict} />
      </section>

      <section className="card" aria-labelledby="share-h">
        <h2 id="share-h">Share it</h2>
        <p className="muted">This page is public. It shows models, volumes and savings, never your email or company.</p>
        <CopyLink tweet={tweet} />
        <p style={{ marginBottom: 0 }}><Link href="/">Run your own →</Link></p>
      </section>

      <section className="card" aria-labelledby="as-h">
        <h2 id="as-h">Assumptions</h2>
        <ul className="muted">
          <li>Prices are public list prices per 1M tokens (see PRICING_SOURCES.md). Meterline’s committed capacity is a flat {ASSUMPTIONS.committedDiscount * 100}% off list price.</li>
          <li>Caching assumes {ASSUMPTIONS.cacheHitRate * 100}% of the repeated prefix is a cache hit, and only applies to prefixes of at least {num(ASSUMPTIONS.minCacheablePrefix)} tokens.</li>
          <li>Routing only applies to “must stay frontier” lines, sending a conservative share of easy requests (5–40% by task) to a cheaper model.</li>
          <li>Levers are applied in order (downgrade, routing, caching, batch, committed), each on what the previous one left, so nothing is double-counted.</li>
        </ul>
      </section>
    </>
  );
}
