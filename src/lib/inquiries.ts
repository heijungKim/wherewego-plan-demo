import { createClient as createServerClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";

export type InquiryStatus = "pending" | "answered" | "closed";

export interface Inquiry {
  id: string;
  userId: string;
  subject: string;
  content: string;
  status: InquiryStatus;
  adminReply: string | null;
  repliedAt: string | null;
  createdAt: string;
}

const INQUIRY_SELECT = "id, user_id, subject, content, status, admin_reply, replied_at, created_at";

function mapInquiry(row: any): Inquiry {
  return {
    id: row.id,
    userId: row.user_id,
    subject: row.subject,
    content: row.content,
    status: row.status,
    adminReply: row.admin_reply,
    repliedAt: row.replied_at,
    createdAt: row.created_at,
  };
}

export async function getMyInquiries(): Promise<Inquiry[]> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return [];

  const { data, error } = await supabase
    .from("inquiries")
    .select(INQUIRY_SELECT)
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  if (error || !data) return [];
  return data.map(mapInquiry);
}

// Caller must already have verified the signed-in user's email against
// ADMIN_EMAIL — there's no in-app admin role, so this bypasses RLS via the
// service role the same way getAllSpotRequestsForAdmin does.
export async function getAllInquiriesForAdmin(): Promise<Inquiry[]> {
  const admin = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } }
  );

  const { data, error } = await admin
    .from("inquiries")
    .select(INQUIRY_SELECT)
    .order("created_at", { ascending: false });

  if (error || !data) return [];
  return data.map(mapInquiry);
}
