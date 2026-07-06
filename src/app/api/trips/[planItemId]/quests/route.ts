import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { hasPremiumAccess } from "@/lib/subscription";

// Unlike /visit, RLS on quest_completions only knows quest_completions.user_id
// — it can't tell whether the referenced plan_item actually belongs to this
// user, so we check that explicitly before writing.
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

  const body = await request.json().catch(() => null);
  const questKey = body?.questKey;
  const completed = body?.completed;
  if (typeof questKey !== "string" || !questKey || typeof completed !== "boolean") {
    return NextResponse.json({ error: "questKey/completed required" }, { status: 400 });
  }

  const { data: item } = await supabase
    .from("plan_items")
    .select("id")
    .eq("id", params.planItemId)
    .eq("user_id", user.id)
    .maybeSingle();
  if (!item) {
    return NextResponse.json({ error: "찾을 수 없어요." }, { status: 404 });
  }

  if (completed) {
    const { error } = await supabase
      .from("quest_completions")
      .upsert(
        { plan_item_id: params.planItemId, user_id: user.id, quest_key: questKey },
        { onConflict: "plan_item_id,quest_key", ignoreDuplicates: true }
      );
    if (error) return NextResponse.json({ error: "처리에 실패했어요." }, { status: 500 });
  } else {
    const { error } = await supabase
      .from("quest_completions")
      .delete()
      .eq("plan_item_id", params.planItemId)
      .eq("quest_key", questKey)
      .eq("user_id", user.id);
    if (error) return NextResponse.json({ error: "처리에 실패했어요." }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
