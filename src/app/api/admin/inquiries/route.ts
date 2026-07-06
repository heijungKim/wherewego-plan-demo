import { NextRequest, NextResponse } from "next/server";
import { createClient as createServerClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import type { InquiryStatus } from "@/lib/inquiries";

const VALID_STATUSES: InquiryStatus[] = ["pending", "answered", "closed"];

export async function PATCH(request: NextRequest) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user?.email || user.email !== process.env.ADMIN_EMAIL) {
    return NextResponse.json({ error: "권한이 없어요." }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const { id, status, adminReply } = body ?? {};
  if (!id || !VALID_STATUSES.includes(status)) {
    return NextResponse.json({ error: "id, status required" }, { status: 400 });
  }

  const admin = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } }
  );

  const update: Record<string, unknown> = { status };
  if (typeof adminReply === "string" && adminReply.trim()) {
    update.admin_reply = adminReply.trim();
    update.replied_at = new Date().toISOString();
  }

  const { error } = await admin.from("inquiries").update(update).eq("id", id);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
