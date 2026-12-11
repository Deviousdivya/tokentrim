import { NextResponse } from "next/server";
import { clientKey, rateLimit } from "@/lib/guard";
import { saveReport } from "@/lib/store";
import { workloadSchema } from "@/lib/types";

export const runtime = "nodejs";

export async function POST(req: Request) {
  if (!(await rateLimit("report", clientKey(req), 60, 3600))) {
    return NextResponse.json({ ok: false, message: "Too many reports this hour." }, { status: 429 });
  }
  const parsed = workloadSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ ok: false, message: "Some workload fields are invalid." }, { status: 400 });
  }
  const id = await saveReport(parsed.data);
  return NextResponse.json({ ok: true, id });
}
