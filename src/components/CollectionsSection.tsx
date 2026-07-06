import Link from "next/link";
import { getCourseCount } from "@/lib/courses";
import type { Category, Concept } from "@/types";
import SectionLabel from "./SectionLabel";

const COLLECTIONS = [
  {
    group: "concept" as const,
    value: "혼자" as Concept,
    title: "혼자여도 괜찮아",
    subtitle: "혼행족을 위한 코스",
    gradient: "from-emerald-800 to-emerald-950",
  },
  {
    group: "concept" as const,
    value: "커플" as Concept,
    title: "오늘은 우리 데이트",
    subtitle: "커플 감성 코스",
    gradient: "from-rose-800 to-rose-950",
  },
  {
    group: "concept" as const,
    value: "가족" as Concept,
    title: "아이와 함께",
    subtitle: "가족 나들이 코스",
    gradient: "from-sky-800 to-sky-950",
  },
  {
    group: "concept" as const,
    value: "반려동물" as Concept,
    title: "멍냥이랑 같이",
    subtitle: "반려동물 동반 코스",
    gradient: "from-amber-800 to-amber-950",
  },
  {
    group: "concept" as const,
    value: "친구" as Concept,
    title: "친구들과 함께",
    subtitle: "우정 여행 코스",
    gradient: "from-indigo-800 to-indigo-950",
  },
  {
    group: "category" as const,
    value: "휴양" as Category,
    title: "쉼표가 필요할 때",
    subtitle: "감성 휴양 코스",
    gradient: "from-purple-800 to-purple-950",
  },
];

export default async function CollectionsSection() {
  const counts = await Promise.all(
    COLLECTIONS.map((c) =>
      getCourseCount(c.group === "concept" ? { concept: c.value } : { category: c.value })
    )
  );

  return (
    <section className="mx-auto max-w-[1600px] px-4 pt-16 md:px-6 lg:px-8">
      <SectionLabel>Collections</SectionLabel>
      <h2 className="mb-1 font-heading text-3xl text-ink-800 md:text-4xl">테마로 떠나는 여행</h2>
      <p className="mb-8 text-brand-900/50">오늘의 기분에 맞는 코스를 골라보세요</p>

      <div className="grid grid-cols-2 gap-5 md:grid-cols-3">
        {COLLECTIONS.map((c, i) => (
          <Link
            key={c.value}
            href={`/home?group=${c.group}&value=${encodeURIComponent(c.value)}#most-loved`}
            className={`group relative flex h-40 flex-col justify-end overflow-hidden rounded-2xl bg-gradient-to-br ${c.gradient} p-5 text-white shadow-sm transition hover:-translate-y-1 hover:shadow-lg md:h-48`}
          >
            <p className="text-xs text-white/60">코스 {counts[i]}</p>
            <p className="mt-1 font-heading text-lg md:text-xl">{c.title}</p>
            <p className="text-sm text-white/70">{c.subtitle}</p>
          </Link>
        ))}
      </div>
    </section>
  );
}
