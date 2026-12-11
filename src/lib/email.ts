import { SITE_NAME, siteUrl } from "./site";

/** Sends the report link through Resend. Returns false (never throws) if unconfigured or failing. */
export async function sendReportEmail(to: string, reportId: string, headline: string): Promise<boolean> {
  const key = process.env.RESEND_API_KEY;
  if (!key) return false;
  const link = `${siteUrl()}/r/${reportId}`;
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
      body: JSON.stringify({
        from: process.env.RESEND_FROM ?? `${SITE_NAME} <onboarding@resend.dev>`,
        to,
        subject: `Your LLM cost report: ${headline}`,
        html: `<p>Here is your saved ${SITE_NAME} report:</p><p><a href="${link}">${link}</a></p><p>${headline}</p><p style="color:#666;font-size:12px">You asked us to email this. Reply to this email to be removed.</p>`,
      }),
    });
    return res.ok;
  } catch {
    return false;
  }
}
