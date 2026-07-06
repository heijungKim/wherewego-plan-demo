import type { Plan } from "@/lib/plans";
import PlanCard from "./PlanCard";
import SectionLabel from "./SectionLabel";

export default function HotPlansSection({
  plans,
  likedIds,
  bookmarkedIds,
}: {
  plans: Plan[];
  likedIds: Set<string>;
  bookmarkedIds: Set<string>;
}) {
  if (plans.length === 0) return null;

  return (
    <section className="mx-auto max-w-[1600px] px-4 pt-16 md:px-6 lg:px-8">
      <SectionLabel>Community Picks</SectionLabel>
      <h2 className="mb-1 font-heading text-3xl text-ink-800 md:text-4xl">인기 여행 계획</h2>
      <p className="mb-8 text-brand-900/50">사람들이 공유하고 좋아요를 누른 여행 계획이에요.</p>
      <div className="grid grid-cols-2 gap-6 sm:grid-cols-3 lg:grid-cols-5">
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
  );
}
