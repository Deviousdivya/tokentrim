import { NextResponse } from "next/server";
import { evaluateWorkload } from "@/lib/engine";
import { sendPriceChangeEmail } from "@/lib/email";
import { getWorkload, listAlertLeads, setLastSavings } from "@/lib/store";

export const runtime = "nodejs";
export const maxDuration = 60;

/** Re-runs saved reports against the CURRENT price table and emails leads whose savings moved by >=10% and >=$10/month. */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }
  const leads = await listAlertLeads();
  let emailed = 0;
  let baselined = 0;
  for (const lead of leads) {
    const w = await getWorkload(lead.report_id);
    if (!w) continue;
    const now = evaluateWorkload(w).monthlySavings;
    if (lead.last_savings === null) {
      await setLastSavings(lead.id, now);
      baselined++;
      continue;
    }
    const diff = Math.abs(now - lead.last_savings);
    if (diff >= 10 && diff >= 0.1 * Math.abs(lead.last_savings)) {
      if (await sendPriceChangeEmail(lead.email, lead.report_id, lead.last_savings, now)) {
        await setLastSavings(lead.id, now);
        emailed++;
      }
    }
  }
  return NextResponse.json({ ok: true, checked: leads.length, baselined, emailed });
}
