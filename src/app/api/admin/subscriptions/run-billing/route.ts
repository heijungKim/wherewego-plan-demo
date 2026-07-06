import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { chargeDueSubscriptions } from "@/lib/subscriptionBilling";

// Manual "지금 청구 실행" trigger from /admin/subscriptions — same billing
// logic as /api/cron/charge-subscriptions, gated by admin session instead of
// the cron secret.
export async function POST() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user?.email || user.email !== process.env.ADMIN_EMAIL) {
    return NextResponse.json({ error: "권한이 없어요." }, { status: 403 });
  }

  const result = await chargeDueSubscriptions();
  return NextResponse.json(result);
}
