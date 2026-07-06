import Image from "next/image";
import Link from "next/link";
import { Heart, Star } from "lucide-react";
import type { Course } from "@/types";

export default function CourseCard({
  course,
  rank,
}: {
  course: Course;
  rank?: number;
}) {
  return (
    <Link
      href={`/course/${course.id}`}
      draggable={false}
      className="group block w-full select-none overflow-hidden rounded-2xl border border-brand-100 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-md"
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-gray-100">
        <Image
          src={course.coverImage}
          alt={course.title}
          fill
          draggable={false}
          sizes="(max-width: 768px) 50vw, 25vw"
          className="pointer-events-none object-cover transition group-hover:scale-105"
        />
        {rank !== undefined && (
          <span className="absolute left-2 top-2 rounded-full bg-black/70 px-3 py-1.5 text-sm font-bold text-white">
            {rank}
          </span>
        )}
      </div>
      <div className="p-4">
        <p className="text-sm font-medium text-brand-600">
          {course.region} · {course.category}
        </p>
        <h3 className="mt-1.5 truncate font-heading text-base text-ink-800">
          {course.title}
        </h3>
        <div className="mt-3 flex items-center justify-between text-sm text-gray-500">
          <span className="flex items-center gap-1">
            <Star size={15} className="fill-yellow-400 text-yellow-400" />
            {course.rating}
          </span>
          <span className="flex items-center gap-1">
            <Heart size={15} />
            {course.likes.toLocaleString()}
          </span>
        </div>
      </div>
    </Link>
  );
}
