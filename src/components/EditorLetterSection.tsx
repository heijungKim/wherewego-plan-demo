import Image from "next/image";
import Link from "next/link";

export default function EditorLetterSection() {
  return (
    <section className="mx-auto max-w-[1600px] px-4 pt-16 md:px-6 lg:px-8">
      <Link
        href="/home?group=category&value=자연#most-loved"
        className="group relative block h-72 overflow-hidden rounded-3xl md:h-80"
      >
        <Image
          src="https://images.unsplash.com/photo-1500534623283-312aade485b7?auto=format&fit=crop&w=1600&q=80"
          alt=""
          fill
          sizes="100vw"
          className="object-cover transition group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-ink-900/90 via-ink-900/50 to-transparent" />
        <div className="relative z-10 flex h-full max-w-lg flex-col justify-center px-8 md:px-12">
          <p className="section-label text-brand-200">Editor&apos;s Letter</p>
          <h3 className="mt-3 font-heading text-3xl text-white md:text-4xl">
            초여름, 볕뉘가 가장 고운 계절
          </h3>
          <p className="mt-4 text-white/70">
            해가 길어지는 요즘, 노을이 오래 머무는 바다마을부터 소나기 뒤 청량해지는 숲길까지.
            서두르지 않고 걷기 좋은 계절의 코스를 모았어요.
          </p>
          <span className="mt-6 inline-flex w-fit items-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-medium text-brand-800">
            계절 코스 보기
          </span>
        </div>
      </Link>
    </section>
  );
}
