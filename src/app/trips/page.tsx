import Link from "next/link";
import { Plus } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import PublicPlansExplorer from "@/components/PublicPlansExplorer";
import PlanCard from "@/components/PlanCard";
import SectionLabel from "@/components/SectionLabel";
import { getMyPlans, getMyBookmarkedPlans, getMyLikedPlanIds } from "@/lib/plans";

export const dynamic = "force-dynamic";

export default async function TripsPage() {
  const [myPlans, bookmarkedPlans] = await Promise.all([getMyPlans(), getMyBookmarkedPlans()]);
  const likedIds = await getMyLikedPlanIds(bookmarkedPlans.map((p) => p.id));

  return (
    <div className="min-h-screen bg-cream-100">
      <Header />
      <PublicPlansExplorer />

      <div className="mx-auto max-w-[1600px] px-4 pb-16 md:px-6 lg:px-8">
        {bookmarkedPlans.length > 0 && (
          <>
            <hr className="mb-10 border-brand-100" />
            <div className="mb-6">
              <SectionLabel>Saved</SectionLabel>
              <h2 className="font-heading text-3xl text-ink-800 md:text-4xl">저장한 코스</h2>
            </div>
            <div className="mb-4 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {bookmarkedPlans.map((plan) => (
                <PlanCard
                  key={plan.id}
                  plan={plan}
                  likedByMe={likedIds.has(plan.id)}
                  bookmarkedByMe
                />
              ))}
            </div>
          </>
        )}

        <hr className="mb-10 border-brand-100" />
        <div className="mb-6 flex items-end justify-between">
          <div>
            <SectionLabel>My Plans</SectionLabel>
            <h2 className="font-heading text-3xl text-ink-800 md:text-4xl">내가 만든 계획</h2>
          </div>
          <Link
            href="/plan"
            className="inline-flex items-center gap-1.5 rounded-full border border-brand-300 px-5 py-2.5 text-sm font-medium text-brand-700 transition hover:bg-brand-50"
          >
            <Plus size={16} />
            새 계획 만들기
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {myPlans.map((plan) => (
            <PlanCard key={plan.id} plan={plan} showOwnerControls />
          ))}

          <Link
            href="/plan"
            className="flex min-h-[220px] flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-brand-200 bg-white/50 p-8 text-center transition hover:border-brand-400 hover:bg-white"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-100 text-brand-600">
              <Plus size={20} />
            </span>
            <p className="font-heading text-base text-ink-800">새 계획 만들기</p>
            <p className="text-sm text-brand-900/40">지도에 장소를 담아보세요</p>
          </Link>
        </div>
      </div>
      <Footer />
    </div>
  );
}
