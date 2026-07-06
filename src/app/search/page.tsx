import Header from "@/components/Header";
import Footer from "@/components/Footer";
import PlanCard from "@/components/PlanCard";
import CourseCard from "@/components/CourseCard";
import SpotCard from "@/components/SpotCard";
import { searchPublicPlans, getMyLikedPlanIds, getMyBookmarkedPlanIds } from "@/lib/plans";
import { searchCourses, searchSpots } from "@/lib/courses";

export const dynamic = "force-dynamic";

export default async function SearchPage({
  searchParams,
}: {
  searchParams: { q?: string };
}) {
  const query = (searchParams.q ?? "").trim();

  const [plans, courses, spots] = query
    ? await Promise.all([searchPublicPlans(query), searchCourses(query), searchSpots(query)])
    : [[], [], []];

  const [likedIds, bookmarkedIds] = await Promise.all([
    getMyLikedPlanIds(plans.map((p) => p.id)),
    getMyBookmarkedPlanIds(plans.map((p) => p.id)),
  ]);

  const totalResults = plans.length + courses.length + spots.length;

  return (
    <div className="min-h-screen bg-cream-100">
      <Header />
      <div className="mx-auto max-w-[1600px] px-4 py-10 md:px-6 lg:px-8">
        <h1 className="mb-2 font-heading text-2xl text-brand-800 md:text-3xl">
          {query ? `"${query}" 검색 결과` : "검색"}
        </h1>

        {!query && <p className="text-brand-900/50">코스나 장소 이름으로 검색해보세요.</p>}

        {query && totalResults === 0 && (
          <p className="text-brand-900/50">검색 결과가 없어요. 다른 키워드로 시도해보세요.</p>
        )}

        {plans.length > 0 && (
          <section className="mt-8">
            <h2 className="mb-4 font-heading text-lg text-brand-800">공유된 코스 ({plans.length})</h2>
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {plans.map((plan) => (
                <PlanCard
                  key={plan.id}
                  plan={plan}
                  likedByMe={likedIds.has(plan.id)}
                  bookmarkedByMe={bookmarkedIds.has(plan.id)}
                />
              ))}
            </div>
          </section>
        )}

        {courses.length > 0 && (
          <section className="mt-10">
            <h2 className="mb-4 font-heading text-lg text-brand-800">추천 코스 ({courses.length})</h2>
            <div className="grid grid-cols-2 gap-6 sm:grid-cols-3 lg:grid-cols-4">
              {courses.map((course) => (
                <CourseCard key={course.id} course={course} />
              ))}
            </div>
          </section>
        )}

        {spots.length > 0 && (
          <section className="mt-10">
            <h2 className="mb-4 font-heading text-lg text-brand-800">장소 ({spots.length})</h2>
            <div className="grid grid-cols-2 gap-6 sm:grid-cols-3 lg:grid-cols-4">
              {spots.map((spot) => (
                <SpotCard key={spot.id} spot={spot} />
              ))}
            </div>
          </section>
        )}
      </div>
      <Footer />
    </div>
  );
}
