"use client";

import { useEffect, useState } from "react";
import clsx from "clsx";
import { CATEGORIES, CONCEPTS, REGIONS } from "@/lib/filters";
import type { Category, Concept, Region } from "@/types";
import type { Plan } from "@/lib/plans";
import PlanCard from "./PlanCard";
import SectionLabel from "./SectionLabel";

type FilterGroup = "concept" | "region" | "category";

const GROUP_LABEL: Record<FilterGroup, string> = {
  concept: "컨셉",
  region: "지역",
  category: "유형",
};

type PlanWithLiked = Plan & { likedByMe: boolean; bookmarkedByMe: boolean };

export default function PublicPlansExplorer() {
  const [group, setGroup] = useState<FilterGroup>("concept");
  const [concept, setConcept] = useState<Concept>(CONCEPTS[0]);
  const [region, setRegion] = useState<Region>(REGIONS[0]);
  const [category, setCategory] = useState<Category>(CATEGORIES[0]);

  const options: string[] =
    group === "concept" ? CONCEPTS : group === "region" ? REGIONS : CATEGORIES;

  const activeValue = group === "concept" ? concept : group === "region" ? region : category;

  function setActiveValue(value: string) {
    if (group === "concept") setConcept(value as Concept);
    if (group === "region") setRegion(value as Region);
    if (group === "category") setCategory(value as Category);
  }

  const [plans, setPlans] = useState<PlanWithLiked[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const params = new URLSearchParams();
    if (group === "concept") params.set("concept", concept);
    if (group === "region") params.set("region", region);
    if (group === "category") params.set("category", category);
    params.set("limit", "10");

    let cancelled = false;
    setLoading(true);
    fetch(`/api/plans/public?${params.toString()}`)
      .then((res) => res.json())
      .then((data) => {
        if (!cancelled) {
          setPlans(data.plans ?? []);
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [group, concept, region, category]);

  return (
    <section className="mx-auto max-w-[1600px] px-4 py-16 md:px-6 lg:px-8">
      <SectionLabel>Hot Now</SectionLabel>
      <h2 className="mb-6 font-heading text-3xl text-ink-800 md:text-4xl">
        지금 가장 핫한 코스
      </h2>

      <div className="mb-5 flex gap-3">
        {(Object.keys(GROUP_LABEL) as FilterGroup[]).map((g) => (
          <button
            key={g}
            onClick={() => setGroup(g)}
            className={clsx(
              "rounded-full px-5 py-2 text-base font-medium transition",
              group === g
                ? "bg-brand-600 text-white"
                : "bg-brand-100 text-brand-800 hover:bg-brand-200"
            )}
          >
            {GROUP_LABEL[g]}
          </button>
        ))}
      </div>

      <div className="mb-8 flex flex-wrap gap-2.5">
        {options.map((option) => (
          <button
            key={option}
            onClick={() => setActiveValue(option)}
            className={clsx(
              "rounded-full border px-4 py-1.5 text-sm font-medium transition",
              activeValue === option
                ? "border-brand-600 bg-brand-50 text-brand-700"
                : "border-brand-200 text-brand-900/50 hover:border-brand-400"
            )}
          >
            {option}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {plans.map((plan) => (
          <PlanCard
            key={plan.id}
            plan={plan}
            likedByMe={plan.likedByMe}
            bookmarkedByMe={plan.bookmarkedByMe}
          />
        ))}
        {!loading && plans.length === 0 && (
          <p className="col-span-full text-sm text-brand-900/40">
            아직 이 조건에 맞는 공유된 여행 계획이 없어요. 첫 번째로 공유해보세요!
          </p>
        )}
      </div>
    </section>
  );
}
