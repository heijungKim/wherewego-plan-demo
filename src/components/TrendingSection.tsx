import Image from "next/image";
import Link from "next/link";
import { Heart, Star } from "lucide-react";
import type { CourseWithReviews } from "@/lib/courses";
import SectionLabel from "./SectionLabel";
import ReviewLine from "./ReviewLine";

export default function TrendingSection({ courses }: { courses: CourseWithReviews[] }) {
  if (courses.length === 0) return null;
  const [featured, ...rest] = courses;
  const featuredReview = featured.reviews[0];

  return (
    <section className="mx-auto max-w-[1600px] px-4 pt-16 md:px-6 lg:px-8">
      <div className="mb-6 flex items-end justify-between">
        <div>
          <SectionLabel>Trending Now</SectionLabel>
          <h2 className="font-heading text-3xl text-ink-800 md:text-4xl">
            요즘, 마음이 향하는 코스
          </h2>
        </div>
        <Link
          href="/plan"
          className="hidden items-center gap-1 text-sm font-medium text-brand-600 hover:underline sm:flex"
        >
          전체 보기 →
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
        <Link
          href={`/course/${featured.id}`}
          className="group relative block aspect-[4/3] overflow-hidden rounded-3xl bg-ink-700 lg:aspect-auto"
        >
          <Image
            src={featured.coverImage}
            alt={featured.title}
            fill
            sizes="(max-width: 1024px) 100vw, 40vw"
            className="object-cover transition group-hover:scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-ink-900/70 via-transparent to-transparent" />
          <div className="absolute left-4 top-4 flex gap-2">
            <span className="rounded-full bg-white/90 px-3 py-1 text-xs font-semibold text-ink-800">
              인기
            </span>
            <span className="rounded-full bg-brand-600 px-3 py-1 text-xs font-semibold text-white">
              베스트
            </span>
          </div>
          <p className="section-label absolute bottom-4 left-4 text-white/80">
            PHOTO · {featured.region} {featured.tags[0] ?? featured.category}
          </p>
        </Link>

        <div className="flex flex-col gap-4">
          <Link
            href={`/course/${featured.id}`}
            className="block rounded-2xl border border-brand-100 bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
          >
            <p className="text-sm font-medium text-brand-600">
              {featured.region} · {featured.category} · {featured.concept}
            </p>
            <h3 className="mt-1 font-heading text-2xl text-ink-800">{featured.title}</h3>
            <p className="mt-2 text-gray-500">{featured.description}</p>
            <div className="mt-3 flex flex-wrap items-center gap-4 text-sm text-gray-500">
              <span className="flex items-center gap-1 font-medium text-yellow-600">
                <Star size={16} className="fill-yellow-400 text-yellow-400" />
                {featured.rating.toFixed(1)}
              </span>
              <span>리뷰 {featured.reviewCount.toLocaleString()}</span>
              <span className="flex items-center gap-1">
                <Heart size={15} />
                {featured.likes.toLocaleString()}
              </span>
            </div>
            {featuredReview && (
              <div className="mt-4 border-t border-brand-50 pt-4">
                <ReviewLine review={featuredReview} />
              </div>
            )}
          </Link>

          {rest.slice(0, 3).map((course) => (
            <Link
              key={course.id}
              href={`/course/${course.id}`}
              className="flex items-center gap-4 rounded-2xl border border-brand-100 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
            >
              <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-gray-100">
                <Image
                  src={course.coverImage}
                  alt={course.title}
                  fill
                  sizes="64px"
                  className="object-cover"
                />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-medium text-brand-600">
                  {course.region} · {course.category}
                </p>
                <h4 className="truncate font-heading text-base text-ink-800">{course.title}</h4>
              </div>
              <div className="shrink-0 text-right text-sm text-gray-500">
                <span className="flex items-center justify-end gap-1 font-medium text-yellow-600">
                  <Star size={13} className="fill-yellow-400 text-yellow-400" />
                  {course.rating.toFixed(1)}
                </span>
                <span className="flex items-center justify-end gap-1">
                  <Heart size={13} />
                  {course.likes.toLocaleString()}
                </span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
