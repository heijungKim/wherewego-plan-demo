import Link from "next/link";
import clsx from "clsx";
import { MOOD_THEME, type TimeMood } from "@/lib/mood";

export default function CTASection({ mood }: { mood: TimeMood }) {
  const theme = MOOD_THEME[mood];

  return (
    <section className="mx-auto max-w-[1600px] px-4 pt-16 md:px-6 lg:px-8">
      <div
        className={clsx(
          "relative overflow-hidden rounded-3xl bg-gradient-to-br px-8 py-16 text-center text-white md:py-20",
          theme.ctaGradient
        )}
      >
        <p className="section-label text-white/70">
          {theme.emoji} {theme.label}
        </p>
        <h2 className="mt-3 font-heading text-3xl md:text-4xl">나만의 여행, 코스로 남겨보세요</h2>
        <p className="mx-auto mt-4 max-w-md text-white/80">
          마음에 드는 코스를 담고 순서를 정하면, 나만의 여행 계획이 완성돼요.
        </p>
        <Link
          href="/plan"
          className="mt-8 inline-flex items-center gap-2 rounded-full bg-white px-8 py-4 text-base font-medium text-brand-800 shadow-lg transition hover:bg-cream-100"
        >
          코스 만들기 시작하기
        </Link>
      </div>
    </section>
  );
}
