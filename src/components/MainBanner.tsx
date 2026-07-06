"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import clsx from "clsx";
import type { Course } from "@/types";
import { useSwipe } from "@/lib/useSwipe";
import { MOOD_THEME, type TimeMood } from "@/lib/mood";

export default function MainBanner({ courses, mood }: { courses: Course[]; mood: TimeMood }) {
  const [index, setIndex] = useState(0);
  const theme = MOOD_THEME[mood];

  useEffect(() => {
    if (courses.length <= 1) return;
    const timer = setInterval(() => {
      setIndex((prev) => (prev + 1) % courses.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [courses.length]);

  const goNext = () => setIndex((prev) => (prev + 1) % courses.length);
  const goPrev = () => setIndex((prev) => (prev - 1 + courses.length) % courses.length);
  const swipeHandlers = useSwipe(goNext, goPrev);

  if (courses.length === 0) return null;
  const active = courses[index];

  return (
    <section
      className="relative h-[460px] w-full touch-pan-y select-none overflow-hidden sm:h-[540px] md:h-[640px]"
      {...swipeHandlers}
    >
      {courses.map((course, i) => (
        <div
          key={course.id}
          className="absolute inset-0 transition-opacity duration-1000 ease-in-out"
          style={{ opacity: i === index ? 1 : 0 }}
        >
          <Image
            src={course.coverImage}
            alt={course.title}
            fill
            priority={i === 0}
            sizes="100vw"
            draggable={false}
            className="pointer-events-none object-cover"
          />
          <div className={clsx("absolute inset-0 bg-gradient-to-t", theme.overlay)} />
        </div>
      ))}

      <div className="pointer-events-none relative z-10 mx-auto flex h-full max-w-[1600px] flex-col justify-end px-4 pb-16 md:px-6 lg:px-8">
        <div className="mb-3 flex items-center gap-3">
          <span
            className={clsx(
              "flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold text-white",
              theme.badge
            )}
          >
            {theme.emoji} {theme.tagline}
          </span>
          <p className={clsx("section-label", theme.labelText)}>TODAY&apos;S PICK</p>
        </div>
        <h2 className="max-w-3xl font-heading text-4xl leading-snug text-white sm:text-5xl md:text-6xl">
          오늘 여행은
          <br />
          <span className={theme.labelText}>{active.title}</span>,<br />
          어때요?
        </h2>
        <p className="mt-5 text-lg text-white/80 md:text-xl">
          {active.region} · {active.category} · {active.concept} 떠나기 좋은 코스
        </p>
        <div className="pointer-events-auto mt-8 flex flex-wrap gap-3">
          <Link
            href={`/course/${active.id}`}
            className="inline-flex w-fit items-center gap-2 rounded-full bg-white px-8 py-4 text-base font-medium text-brand-800 shadow-lg transition hover:bg-cream-100 md:text-lg"
          >
            코스 보러 가기
          </Link>
          <Link
            href={`/course/${active.id}#route`}
            className="inline-flex w-fit items-center gap-2 rounded-full border border-white/50 px-8 py-4 text-base font-medium text-white transition hover:bg-white/10 md:text-lg"
          >
            루트로 둘러보기
          </Link>
        </div>
      </div>

      <p className="pointer-events-none absolute bottom-7 left-4 z-10 section-label text-white/60 md:left-6 lg:left-8">
        PHOTO · {active.region} {active.tags[0] ?? active.category}
      </p>

      <div className="pointer-events-none absolute bottom-7 left-1/2 z-10 flex -translate-x-1/2 gap-2.5">
        {courses.map((course, i) => (
          <button
            key={course.id}
            onClick={() => setIndex(i)}
            aria-label={`${i + 1}번째 배너로 이동`}
            className={clsx(
              "pointer-events-auto h-2.5 rounded-full transition-all",
              i === index ? "w-8 bg-white" : "w-2.5 bg-white/40"
            )}
          />
        ))}
      </div>
    </section>
  );
}
