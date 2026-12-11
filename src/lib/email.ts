import { SITE_NAME, siteUrl } from "./site";

/** Sends through Resend. Returns false (never throws) if unconfigured or failing. */
export async function sendEmail(to: string, subject: string, html: string): Promise<boolean> {
  const key = process.env.RESEND_API_KEY;
  if (!key) return false;
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
      body: JSON.stringify({ from: process.env.RESEND_FROM ?? `${SITE_NAME} <onboarding@resend.dev>`, to, subject, html }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

const footer = `<p style="color:#666;font-size:12px">You asked us to email this. Reply to this email to be removed.</p>`;

export function sendReportEmail(to: string, reportId: string, headline: string) {
  const link = `${siteUrl()}/r/${reportId}`;
  return sendEmail(to, `Your LLM cost report: ${headline}`, `<p>Here is your saved ${SITE_NAME} report:</p><p><a href="${link}">${link}</a></p><p>${headline}</p>${footer}`);
}

export function sendPriceChangeEmail(to: string, reportId: string, before: number, after: number) {
  const link = `${siteUrl()}/r/${reportId}`;
  return sendEmail(to, `Provider prices changed: your savings moved`, `<p>Prices changed for your stack. Estimated monthly savings went from $${Math.round(before)} to $${Math.round(after)}.</p><p><a href="${link}">See the updated report</a></p>${footer}`);
}
