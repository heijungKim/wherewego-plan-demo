import { createClient } from "@/lib/supabase/server";
import { mapSpot } from "@/lib/courses";
import type { Category, Concept, Region, Spot } from "@/types";

export interface PlanStop extends Spot {
  planItemId: string;
  visitedAt: string | null;
}

export interface Plan {
  id: string;
  title: string;
  description: string | null;
  createdAt: string;
  isPublic: boolean;
  region: Region | null;
  category: Category | null;
  concept: Concept | null;
  likesCount: number;
  ownerId: string;
  ownerName: string;
  spots: PlanStop[];
}

function mapPlan(row: any): Plan {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    createdAt: row.created_at,
    isPublic: row.is_public,
    region: row.region,
    category: row.category,
    concept: row.concept,
    likesCount: row.likes_count ?? 0,
    ownerId: row.user_id,
    ownerName: "여행자",
    spots: (row.plan_items ?? [])
      .sort((a: any, b: any) => a.position - b.position)
      .map((item: any) => ({
        ...mapSpot(item.spots),
        planItemId: item.id,
        visitedAt: item.visited_at,
      })),
  };
}

const PLAN_SELECT =
  "id, title, description, created_at, is_public, region, category, concept, likes_count, user_id, plan_items(id, position, visited_at, spots(*))";

async function attachOwnerNames(plans: Plan[]): Promise<Plan[]> {
  const ownerIds = Array.from(new Set(plans.map((p) => p.ownerId)));
  if (ownerIds.length === 0) return plans;

  const supabase = createClient();
  const { data, error } = await supabase.from("public_profiles").select("id, name").in("id", ownerIds);
  if (error) throw error;

  const nameById = new Map((data ?? []).map((row) => [row.id, row.name as string]));
  return plans.map((plan) => ({ ...plan, ownerName: nameById.get(plan.ownerId) ?? "여행자" }));
}

export async function getMyPlans(): Promise<Plan[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("plans")
    .select(PLAN_SELECT)
    .order("created_at", { ascending: false });

  if (error) throw error;
  return (data ?? []).map(mapPlan);
}

export async function getPublicPlans(
  filters: { category?: Category; concept?: Concept; region?: Region } = {},
  limit = 20
): Promise<Plan[]> {
  const supabase = createClient();
  let query = supabase.from("plans").select(PLAN_SELECT).eq("is_public", true);

  if (filters.category) query = query.eq("category", filters.category);
  if (filters.concept) query = query.eq("concept", filters.concept);
  if (filters.region) query = query.eq("region", filters.region);

  const { data, error } = await query.order("likes_count", { ascending: false }).limit(limit);
  if (error) throw error;
  return attachOwnerNames((data ?? []).map(mapPlan));
}

export async function searchPublicPlans(query: string, limit = 30): Promise<Plan[]> {
  const supabase = createClient();
  const term = query.trim();
  if (!term) return [];

  const { data, error } = await supabase
    .from("plans")
    .select(PLAN_SELECT)
    .eq("is_public", true)
    .or(`title.ilike.%${term}%,description.ilike.%${term}%`)
    .order("likes_count", { ascending: false })
    .limit(limit);

  if (error) throw error;
  return attachOwnerNames((data ?? []).map(mapPlan));
}

export async function getPlanById(id: string): Promise<Plan | undefined> {
  const supabase = createClient();
  const { data, error } = await supabase.from("plans").select(PLAN_SELECT).eq("id", id).maybeSingle();
  if (error) throw error;
  if (!data) return undefined;
  const [plan] = await attachOwnerNames([mapPlan(data)]);
  return plan;
}

export async function getMyLikedPlanIds(planIds: string[]): Promise<Set<string>> {
  if (planIds.length === 0) return new Set();
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return new Set();

  const { data, error } = await supabase
    .from("plan_likes")
    .select("plan_id")
    .eq("user_id", user.id)
    .in("plan_id", planIds);

  if (error) throw error;
  return new Set((data ?? []).map((row) => row.plan_id as string));
}

export async function getMyBookmarkedPlanIds(planIds: string[]): Promise<Set<string>> {
  if (planIds.length === 0) return new Set();
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return new Set();

  const { data, error } = await supabase
    .from("plan_bookmarks")
    .select("plan_id")
    .eq("user_id", user.id)
    .in("plan_id", planIds);

  if (error) throw error;
  return new Set((data ?? []).map((row) => row.plan_id as string));
}

export async function getMyBookmarkedPlans(): Promise<Plan[]> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return [];

  const { data, error } = await supabase
    .from("plan_bookmarks")
    .select(`created_at, plans(${PLAN_SELECT})`)
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  if (error) throw error;
  const plans = (data ?? []).map((row: any) => mapPlan(row.plans)).filter(Boolean);
  return attachOwnerNames(plans);
}

// Keyed `${planItemId}:${questKey}` so a client component can do a plain Set
// lookup per stop/quest without a nested data structure.
export async function getQuestCompletions(planId: string): Promise<Set<string>> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return new Set();

  const { data, error } = await supabase
    .from("quest_completions")
    .select("quest_key, plan_items!inner(id, plan_id)")
    .eq("plan_items.plan_id", planId);

  if (error) throw error;
  return new Set(
    (data ?? []).map((row: any) => `${row.plan_items.id}:${row.quest_key}`)
  );
}

export interface PlanReview {
  id: string;
  planId: string;
  userId: string;
  authorName: string;
  rating: number;
  content: string;
  createdAt: string;
  updatedAt: string;
}

export async function getPlanReviews(planId: string): Promise<PlanReview[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("plan_reviews")
    .select("id, plan_id, user_id, rating, content, created_at, updated_at")
    .eq("plan_id", planId)
    .order("created_at", { ascending: false });

  if (error) throw error;
  const reviews = data ?? [];
  if (reviews.length === 0) return [];

  const authorIds = Array.from(new Set(reviews.map((r) => r.user_id)));
  const { data: profiles, error: profileError } = await supabase
    .from("public_profiles")
    .select("id, name")
    .in("id", authorIds);
  if (profileError) throw profileError;

  const nameById = new Map((profiles ?? []).map((row) => [row.id, row.name as string]));

  return reviews.map((r) => ({
    id: r.id,
    planId: r.plan_id,
    userId: r.user_id,
    authorName: nameById.get(r.user_id) ?? "여행자",
    rating: Number(r.rating),
    content: r.content,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  }));
}
