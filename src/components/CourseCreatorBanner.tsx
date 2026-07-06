import { Heart, MapPin } from "lucide-react";
import type { CreatorCourseStats } from "@/lib/courses";

export default function CourseCreatorBanner({
  name,
  handle,
  stats,
}: {
  name: string;
  handle: string;
  stats: CreatorCourseStats;
}) {
  return (
    <div className="mb-8 flex items-center gap-5 rounded-2xl border border-brand-100 bg-white p-6 shadow-sm">
      <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-brand-100 font-heading text-2xl text-brand-700">
        {name[0]}
      </div>
      <div>
        <p className="section-label text-brand-400">Course Creator</p>
        <p className="mt-1 font-heading text-lg text-ink-800">
          {name} <span className="text-sm font-normal text-brand-900/40">@{handle}</span>
        </p>
        <div className="mt-1 flex flex-wrap items-center gap-4 text-sm text-brand-900/60">
          <span className="flex items-center gap-1">
            <MapPin size={15} />
            총 보유 코스 {stats.courseCount}
          </span>
          <span className="flex items-center gap-1">
            <Heart size={15} />
            총 좋아요 {stats.totalLikes.toLocaleString()}
          </span>
        </div>
      </div>
    </div>
  );
}
