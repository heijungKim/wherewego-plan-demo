import { NextResponse } from "next/server";
import { getPublicPlans, getMyLikedPlanIds, getMyBookmarkedPlanIds } from "@/lib/plans";
import type { Category, Concept, Region } from "@/types";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const category = searchParams.get("category") as Category | null;
  const concept = searchParams.get("concept") as Concept | null;
  const region = searchParams.get("region") as Region | null;
  const limit = Number(searchParams.get("limit") ?? 20);

  const plans = await getPublicPlans(
    {
      category: category ?? undefined,
      concept: concept ?? undefined,
      region: region ?? undefined,
    },
    limit
  );
  const [likedIds, bookmarkedIds] = await Promise.all([
    getMyLikedPlanIds(plans.map((p) => p.id)),
    getMyBookmarkedPlanIds(plans.map((p) => p.id)),
  ]);

  return NextResponse.json({
    plans: plans.map((plan) => ({
      ...plan,
      likedByMe: likedIds.has(plan.id),
      bookmarkedByMe: bookmarkedIds.has(plan.id),
    })),
  });
}
