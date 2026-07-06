import Header from "@/components/Header";
import Footer from "@/components/Footer";
import MainBanner from "@/components/MainBanner";
import TrendingSection from "@/components/TrendingSection";
import CollectionsSection from "@/components/CollectionsSection";
import HotPlansSection from "@/components/HotPlansSection";
import MostLovedSection from "@/components/MostLovedSection";
import EditorLetterSection from "@/components/EditorLetterSection";
import RealReviewsSection from "@/components/RealReviewsSection";
import CTASection from "@/components/CTASection";
import { getTrendingCoursesWithReviews } from "@/lib/courses";
import { getPublicPlans, getMyLikedPlanIds, getMyBookmarkedPlanIds } from "@/lib/plans";
import { getTimeMood } from "@/lib/mood";

export const dynamic = "force-dynamic";

export default async function HomePage({
  searchParams,
}: {
  searchParams: { group?: string; value?: string };
}) {
  const mood = getTimeMood();
  const trending = await getTrendingCoursesWithReviews();
  const hotPlans = await getPublicPlans({}, 5);
  const [likedIds, bookmarkedIds] = await Promise.all([
    getMyLikedPlanIds(hotPlans.map((p) => p.id)),
    getMyBookmarkedPlanIds(hotPlans.map((p) => p.id)),
  ]);

  return (
    <div className="min-h-screen bg-cream-100">
      <Header />
      <MainBanner courses={trending} mood={mood} />
      <TrendingSection courses={trending} />
      <CollectionsSection />
      <HotPlansSection plans={hotPlans} likedIds={likedIds} bookmarkedIds={bookmarkedIds} />
      <MostLovedSection initialGroup={searchParams.group} initialValue={searchParams.value} />
      <EditorLetterSection />
      <RealReviewsSection />
      <CTASection mood={mood} />
      <Footer />
    </div>
  );
}
