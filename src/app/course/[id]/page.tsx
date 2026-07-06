import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { MessageCircle, Star } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import RouteTimeline from "@/components/RouteTimeline";
import CourseCreatorBanner from "@/components/CourseCreatorBanner";
import LikeButton from "@/components/LikeButton";
import KakaoMap from "@/components/KakaoMap";
import SectionLabel from "@/components/SectionLabel";
import {
  getCourseById,
  getRouteForCourse,
  getCourseCreatorStats,
  getMyLikedCourseIds,
} from "@/lib/courses";

export const dynamic = "force-dynamic";

function estimateDuration(stopCount: number): string {
  if (stopCount <= 2) return "가벼운 나들이 (~2시간)";
  if (stopCount <= 4) return "반나절 (~3시간)";
  if (stopCount <= 6) return "반나절 (~5시간)";
  if (stopCount <= 8) return "하루 종일 (~7시간)";
  return "1박 2일";
}

export default async function CourseDetailPage({ params }: { params: { id: string } }) {
  const course = await getCourseById(params.id);
  if (!course) notFound();

  const [stops, creatorStats, likedIds] = await Promise.all([
    getRouteForCourse(course.id),
    getCourseCreatorStats(course.creatorName),
    getMyLikedCourseIds([course.id]),
  ]);

  return (
    <div className="min-h-screen bg-cream-100">
      <Header />
      <div className="relative h-48 w-full bg-ink-700 md:h-60">
        <Image src={course.coverImage} alt={course.title} fill className="object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-ink-900/70 to-transparent" />
      </div>

      <div className="mx-auto max-w-[1600px] px-4 py-8 md:px-6 lg:px-8">
        <CourseCreatorBanner
          name={course.creatorName}
          handle={course.creatorHandle}
          stats={creatorStats}
        />

        <p className="text-sm font-medium text-brand-600">
          {course.region} · {course.category} · {course.concept}
        </p>
        <h1 className="mt-1 font-heading text-2xl text-ink-800 md:text-3xl">{course.title}</h1>
        <div className="mt-2 flex items-center gap-4 text-sm text-gray-500">
          <span className="flex items-center gap-1">
            <Star size={14} className="fill-yellow-400 text-yellow-400" />
            {course.rating}
          </span>
          <span className="flex items-center gap-1">
            <MessageCircle size={14} />
            리뷰 {course.reviewCount.toLocaleString()}
          </span>
          <LikeButton
            target="course"
            id={course.id}
            initialLiked={likedIds.has(course.id)}
            initialCount={course.likes}
          />
        </div>
        <p className="mt-4 text-gray-600">{course.description}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {course.tags.map((tag) => (
            <span
              key={tag}
              className="rounded-full bg-brand-50 px-3 py-1 text-xs font-medium text-brand-700"
            >
              #{tag}
            </span>
          ))}
        </div>

        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href={`/plan?add=${course.id}`}
            className="inline-flex items-center gap-2 rounded-full bg-brand-600 px-6 py-3 text-sm font-medium text-white transition hover:bg-brand-700"
          >
            코스 저장하기
          </Link>
        </div>

        <hr className="my-8 border-brand-100" />

        <div className="mb-6 flex flex-wrap items-end justify-between gap-2">
          <div>
            <SectionLabel>The Route</SectionLabel>
            <h2 id="route" className="scroll-mt-24 font-heading text-2xl text-ink-800">
              이 코스를 만든 사람의 여행 루트 {stops.length}곳
            </h2>
          </div>
          <p className="text-sm text-brand-900/50">예상 소요 · {estimateDuration(stops.length)}</p>
        </div>
        <div className="mb-6">
          <KakaoMap spots={stops} />
        </div>
        <RouteTimeline stops={stops} />

        <div className="mt-4 rounded-2xl bg-gradient-to-br from-brand-500 to-brand-700 p-8 text-white">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h3 className="font-heading text-xl">이 코스가 마음에 드셨나요?</h3>
              <p className="mt-1 text-white/80">
                이 코스의 장소들을 계획짜기에 담아 나만의 코스로 다듬어보세요.
              </p>
            </div>
            <Link
              href={`/plan?add=${course.id}`}
              className="inline-flex shrink-0 items-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-medium text-brand-800 transition hover:bg-cream-100"
            >
              계획짜기에서 담아보기
            </Link>
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );
}
