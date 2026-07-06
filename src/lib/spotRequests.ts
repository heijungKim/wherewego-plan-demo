import { createClient as createServerClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";

export type SpotRequestStatus = "pending" | "approved" | "rejected";

export interface SpotRequest {
  id: string;
  userId: string;
  name: string;
  region: string | null;
  district: string | null;
  type: string | null;
  address: string | null;
  reason: string | null;
  imageUrl: string | null;
  highlights: string[];
  status: SpotRequestStatus;
  createdAt: string;
}

const SPOT_REQUEST_SELECT =
  "id, user_id, name, region, district, type, address, reason, image_url, highlights, status, created_at";

function mapSpotRequest(row: any): SpotRequest {
  return {
    id: row.id,
    userId: row.user_id,
    name: row.name,
    region: row.region,
    district: row.district,
    type: row.type,
    address: row.address,
    reason: row.reason,
    imageUrl: row.image_url,
    highlights: row.highlights ?? [],
    status: row.status,
    createdAt: row.created_at,
  };
}

export async function getMySpotRequests(): Promise<SpotRequest[]> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return [];

  const { data, error } = await supabase
    .from("spot_requests")
    .select(SPOT_REQUEST_SELECT)
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  if (error || !data) return [];
  return data.map(mapSpotRequest);
}

// There's no in-app admin role — the caller must already have verified the
// signed-in user's email against ADMIN_EMAIL before calling this. Uses the
// service-role key to bypass RLS (regular users can only see their own rows).
export async function getAllSpotRequestsForAdmin(): Promise<SpotRequest[]> {
  const admin = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } }
  );

  const { data, error } = await admin
    .from("spot_requests")
    .select(SPOT_REQUEST_SELECT)
    .order("created_at", { ascending: false });

  if (error || !data) return [];
  return data.map(mapSpotRequest);
}
