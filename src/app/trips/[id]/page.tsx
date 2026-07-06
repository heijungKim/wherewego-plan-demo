import Link from "next/link";
import { notFound } from "next/navigation";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import SpotCard from "@/components/SpotCard";
import KakaoMap from "@/components/KakaoMap";
import LikeButton from "@/components/LikeButton";
import BookmarkButton from "@/components/BookmarkButton";
import PlanVisibilityToggle from "@/components/PlanVisibilityToggle";
import CreatorBanner from "@/components/CreatorBanner";
import PlanReviews from "@/components/PlanReviews";
import { getPlanById, getMyLikedPlanIds, getMyBookmarkedPlanIds, getPlanReviews } from "@/lib/plans";
import { getCreatorProfile } from "@/lib/profile";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function PlanDetailPage({ params }: { params: { id: string } }) {
  const plan = await getPlanById(params.id);
  if (!plan) notFound();

  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const isOwner = user?.id === plan.ownerId;

  const [likedIds, bookmarkedIds, creator, reviews] = await Promise.all([
    getMyLikedPlanIds([plan.id]),
    getMyBookmarkedPlanIds([plan.id]),
    getCreatorProfile(plan.ownerId),
    getPlanReviews(plan.id),
  ]);

  return (
    <div className="min-h-screen bg-cream-100">
      <Header />
      <div className="mx-auto max-w-[1600px] px-4 py-10 md:px-6 lg:px-8">
        <CreatorBanner creator={creator} />

        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-brand-600">
              {[plan.region, plan.category, plan.concept].filter(Boolean).join(" · ")}
            </p>
            <h1 className="mt-1 font-heading text-2xl text-brand-800 md:text-3xl">{plan.title}</h1>
            <p className="mt-1 text-sm text-brand-900/40">장소 {plan.spots.length}곳</p>
          </div>
          <div className="flex items-center gap-3">
            <LikeButton
              id={plan.id}
              initialLiked={likedIds.has(plan.id)}
              initialCount={plan.likesCount}
            />
            <BookmarkButton planId={plan.id} initialBookmarked={bookmarkedIds.has(plan.id)} />
            {isOwner && (
              <>
                <PlanVisibilityToggle planId={plan.id} initialPublic={plan.isPublic} />
                <Link
                  href={`/trips/${plan.id}/live`}
                  className="rounded-full bg-brand-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-brand-700"
                >
                  실시간 모드 시작
                </Link>
              </>
            )}
          </div>
        </div>

        <div className="mb-6">
          <KakaoMap spots={plan.spots} />
        </div>

        <div className="grid grid-cols-2 gap-6 sm:grid-cols-3 lg:grid-cols-4">
          {plan.spots.map((spot, idx) => (
            <SpotCard key={spot.id} spot={spot} rank={idx + 1} />
          ))}
        </div>

        <hr className="my-10 border-brand-100" />
        <PlanReviews planId={plan.id} initialReviews={reviews} currentUserId={user?.id ?? null} />
      </div>
      <Footer />
    </div>
  );
}
