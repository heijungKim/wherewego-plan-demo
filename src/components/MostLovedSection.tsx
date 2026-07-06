"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Heart, Star } from "lucide-react";
import clsx from "clsx";
import { CATEGORIES, CONCEPTS, REGIONS } from "@/lib/filters";
import type { Category, Concept, Course, Region } from "@/types";
import SectionLabel from "./SectionLabel";

type FilterGroup = "category" | "concept" | "region";

const GROUP_LABEL: Record<FilterGroup, string> = {
  category: "카테고리",
  concept: "컨셉",
  region: "지역",
};

function isFilterGroup(value: string | undefined): value is FilterGroup {
  return value === "category" || value === "concept" || value === "region";
}

export default function MostLovedSection({
  initialGroup,
  initialValue,
}: {
  initialGroup?: string;
  initialValue?: string;
}) {
  const startGroup: FilterGroup = isFilterGroup(initialGroup) ? initialGroup : "category";
  const [group, setGroup] = useState<FilterGroup>(startGroup);
  const [category, setCategory] = useState<Category>(
    startGroup === "category" && initialValue ? (initialValue as Category) : CATEGORIES[0]
  );
  const [concept, setConcept] = useState<Concept>(
    startGroup === "concept" && initialValue ? (initialValue as Concept) : CONCEPTS[0]
  );
  const [region, setRegion] = useState<Region>(
    startGroup === "region" && initialValue ? (initialValue as Region) : REGIONS[0]
  );

  const options: string[] =
    group === "category" ? CATEGORIES : group === "concept" ? CONCEPTS : REGIONS;

  const activeValue = group === "category" ? category : group === "concept" ? concept : region;

  function setActiveValue(value: string) {
    if (group === "category") setCategory(value as Category);
    if (group === "concept") setConcept(value as Concept);
    if (group === "region") setRegion(value as Region);
  }

  const [courses, setCourses] = useState<Course[]>([]);

  useEffect(() => {
    const params = new URLSearchParams();
    if (group === "category") params.set("category", category);
    if (group === "concept") params.set("concept", concept);
    if (group === "region") params.set("region", region);

    let cancelled = false;
    fetch(`/api/courses/top10?${params.toString()}`)
      .then((res) => res.json())
      .then((data) => {
        if (!cancelled) setCourses(data.courses ?? []);
      });

    return () => {
      cancelled = true;
    };
  }, [group, category, concept, region]);

  return (
    <section id="most-loved" className="mx-auto max-w-[1600px] scroll-mt-24 px-4 py-16 md:px-6 lg:px-8">
      <SectionLabel>Most Loved</SectionLabel>
      <h2 className="mb-6 font-heading text-3xl text-ink-800 md:text-4xl">
        지금 가장 사랑받는 코스 TOP 10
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

      <div className="columns-1 gap-6 md:columns-2">
        {courses.map((course, idx) => (
          <Link
            key={course.id}
            href={`/course/${course.id}`}
            className="mb-4 flex items-center gap-4 break-inside-avoid rounded-2xl border border-brand-100 bg-white p-3 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
          >
            <span className="w-6 shrink-0 text-center font-heading text-lg text-brand-300">
              {idx + 1}
            </span>
            <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-gray-100">
              <Image
                src={course.coverImage}
                alt={course.title}
                fill
                sizes="56px"
                className="object-cover"
              />
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs text-brand-600">
                {course.region} · {course.category}
              </p>
              <p className="truncate font-heading text-base text-ink-800">{course.title}</p>
            </div>
            <div className="shrink-0 text-right text-sm text-gray-500">
              <p className="flex items-center justify-end gap-1 font-medium text-yellow-600">
                <Star size={13} className="fill-yellow-400 text-yellow-400" />
                {course.rating.toFixed(1)}
              </p>
              <p className="flex items-center justify-end gap-1">
                <Heart size={13} />
                {course.likes.toLocaleString()}
              </p>
            </div>
          </Link>
        ))}
        {courses.length === 0 && (
          <p className="text-sm text-gray-400">해당 조건에 맞는 코스가 아직 없어요.</p>
        )}
      </div>
    </section>
  );
}
