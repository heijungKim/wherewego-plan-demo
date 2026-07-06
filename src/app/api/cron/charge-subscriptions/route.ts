import { NextRequest, NextResponse } from "next/server";
import { getSetting } from "@/lib/appSettings";
import { chargeDueSubscriptions } from "@/lib/subscriptionBilling";

// Meant for an external scheduler (e.g. Vercel Cron) to call once daily,
// protected by CRON_SECRET (set via /admin/settings) instead of a user
// session. For manual testing from the admin UI, use
// /api/admin/subscriptions/run-billing instead, which is session-gated.
export async function POST(request: NextRequest) {
  const expected = await getSetting("CRON_SECRET");
  const provided = request.headers.get("x-cron-secret");

  if (!expected || provided !== expected) {
    return NextResponse.json({ error: "권한이 없어요." }, { status: 403 });
  }

  const result = await chargeDueSubscriptions();
  return NextResponse.json(result);
}
