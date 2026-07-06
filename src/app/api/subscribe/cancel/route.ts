import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { cancelMySubscription } from "@/lib/subscriptionBilling";

export async function POST() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "로그인이 필요해요." }, { status: 401 });
  }

  await cancelMySubscription(user.id);
  return NextResponse.json({ ok: true });
}
