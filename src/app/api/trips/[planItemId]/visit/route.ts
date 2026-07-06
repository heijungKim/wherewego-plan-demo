import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { hasPremiumAccess } from "@/lib/subscription";

// Marks a plan_item as visited. No separate ownership check needed: RLS on
// plan_items already restricts update/select to auth.uid() = user_id, so a
// non-owner's request simply updates 0 rows, which we treat as 404.
export async function POST(
  request: NextRequest,
  { params }: { params: { planItemId: string } }
) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "로그인이 필요해요." }, { status: 401 });
  }
  if (!(await hasPremiumAccess())) {
    return NextResponse.json({ error: "프리미엄 구독이 필요한 기능이에요." }, { status: 403 });
  }

  const { data, error } = await supabase
    .from("plan_items")
    .update({ visited_at: new Date().toISOString() })
    .eq("id", params.planItemId)
    .select("id, visited_at")
    .maybeSingle();

  if (error) {
    return NextResponse.json({ error: "처리에 실패했어요." }, { status: 500 });
  }
  if (!data) {
    return NextResponse.json({ error: "찾을 수 없어요." }, { status: 404 });
  }
  return NextResponse.json({ visitedAt: data.visited_at });
}
