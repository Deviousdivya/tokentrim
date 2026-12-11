import { NextResponse } from "next/server";
import { evaluateWorkload } from "@/lib/engine";
import { sendReportEmail } from "@/lib/email";
import { usd } from "@/lib/format";
import { clientKey, rateLimit } from "@/lib/guard";
import { getWorkload, saveLead } from "@/lib/store";
import { leadSchema } from "@/lib/types";

export const runtime = "nodejs";

export async function POST(req: Request) {
  if (!(await rateLimit("lead", clientKey(req), 5, 3600))) {
    return NextResponse.json({ ok: false, message: "Too many submissions. Try again in an hour." }, { status: 429 });
  }
  const parsed = leadSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ ok: false, message: "Please enter a valid email address." }, { status: 400 });
  }
  const lead = parsed.data;
  const workload = await getWorkload(lead.reportId);
  if (!workload) return NextResponse.json({ ok: false, message: "Report not found." }, { status: 404 });

  const report = evaluateWorkload(workload);
  const stored = await saveLead(lead);
  const emailed =
    lead.intent === "price_alert"
      ? false
      : await sendReportEmail(lead.email, lead.reportId, `save ${usd(report.annualSavings)}/yr`);
  return NextResponse.json({ ok: true, stored, emailed });
}
