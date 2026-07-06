import { createClient } from "@/lib/supabase/server";
import type { Profile } from "@/types";

export async function getMyProfile(): Promise<{ email: string | null; profile: Profile | null }> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { email: null, profile: null };

  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  if (error) throw error;

  return {
    email: user.email ?? null,
    profile: data
      ? {
          id: data.id,
          name: data.name,
          birthDate: data.birth_date,
          gender: data.gender,
          phone: data.phone,
        }
      : null,
  };
}

export interface CreatorProfile {
  id: string;
  name: string;
  publishedCount: number;
  totalLikes: number;
}

export async function getCreatorProfile(userId: string): Promise<CreatorProfile> {
  const supabase = createClient();

  const [{ data: profileRow }, { data: planRows, error: planError }] = await Promise.all([
    supabase.from("public_profiles").select("id, name").eq("id", userId).maybeSingle(),
    supabase.from("plans").select("likes_count").eq("user_id", userId).eq("is_public", true),
  ]);

  if (planError) throw planError;

  const plans = planRows ?? [];
  return {
    id: userId,
    name: profileRow?.name ?? "여행자",
    publishedCount: plans.length,
    totalLikes: plans.reduce((sum, row) => sum + (row.likes_count ?? 0), 0),
  };
}
