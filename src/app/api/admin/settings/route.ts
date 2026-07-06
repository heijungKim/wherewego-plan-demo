import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { MANAGED_SETTING_KEYS, setSetting, type ManagedSettingKey } from "@/lib/appSettings";

// Lets the admin set/rotate third-party API keys from /admin/settings. Same
// ADMIN_EMAIL gate as /api/admin/spot-requests, re-checked here since a
// page-level check alone wouldn't stop a direct request to this route.
export async function POST(request: NextRequest) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user?.email || user.email !== process.env.ADMIN_EMAIL) {
    return NextResponse.json({ error: "권한이 없어요." }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const { key, value } = body ?? {};
  if (!MANAGED_SETTING_KEYS.includes(key) || typeof value !== "string" || !value.trim()) {
    return NextResponse.json({ error: "key, value(빈 값 아님) required" }, { status: 400 });
  }

  try {
    await setSetting(key as ManagedSettingKey, value.trim());
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "저장에 실패했어요." }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
