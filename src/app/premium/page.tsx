import Link from "next/link";
import {
  CheckCircle2,
  CloudRain,
  Compass,
  type LucideIcon,
  MapPinned,
  Navigation,
  Ruler,
  Sparkles,
  TrendingUp,
  Trophy,
} from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { createClient } from "@/lib/supabase/server";
import { hasPremiumAccess } from "@/lib/subscription";

export const dynamic = "force-dynamic";

interface Feature {
  icon: LucideIcon;
  title: string;
  desc: string;
  live: boolean;
}

const FEATURES: Feature[] = [
  {
    icon: Sparkles,
    title: "AI 여행 코스 생성기",
    desc: "지역·동행·스타일 몇 가지만 답하면, 실제 등록된 장소들로 나만의 하루 코스를 AI가 바로 완성해요.",
    live: true,
  },
  {
    icon: MapPinned,
    title: "지도 기반 코스 표시",
    desc: "내 코스의 모든 장소와 동선을 지도 위에서 한눈에 확인해요.",
    live: true,
  },
  {
    icon: Compass,
    title: "실시간 GPS 위치 확인",
    desc: "지금 내가 코스의 어디쯤 있는지 지도 위에서 실시간으로 확인해요.",
    live: true,
  },
  {
    icon: Navigation,
    title: "다음 목적지 자동 안내",
    desc: "다음 목적지까지 남은 거리·시간을 알려주고, 탭 한 번으로 카카오맵 길찾기로 이어드려요.",
    live: true,
  },
  {
    icon: CheckCircle2,
    title: "목적지 도착 체크",
    desc: "목적지 근처에 도착하면 도착 확인 버튼이 떠서, 눌러서 코스 완주 기록을 남길 수 있어요.",
    live: true,
  },
  {
    icon: Ruler,
    title: "이동거리 표시",
    desc: "여행 진행 모드를 켜둔 동안 이동한 거리를 실시간으로 보여줘요.",
    live: true,
  },
  {
    icon: TrendingUp,
    title: "여행 진행률 표시",
    desc: "코스 중 몇 곳을 남겨두고 있는지 진행 상황을 한눈에 확인해요.",
    live: true,
  },
  {
    icon: CloudRain,
    title: "날씨 반영 대안 추천",
    desc: "다음 장소에 비나 눈 예보가 있으면, 짜둔 코스 안의 실내 맛집 대안을 바로 알려드려요.",
    live: true,
  },
  {
    icon: Trophy,
    title: "퀘스트 모드",
    desc: "장소 유형(명소·맛집·놀거리)별 미션을 깨면서, 게임처럼 즐기는 여행을 경험해요.",
    live: true,
  },
];

export default async function PremiumPage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const isSubscribed = user ? await hasPremiumAccess() : false;

  return (
    <div className="min-h-screen bg-cream-100">
      <Header />

      <section className="relative overflow-hidden bg-gradient-to-br from-brand-700 via-brand-600 to-brand-500 px-4 py-20 text-center text-white md:px-6 lg:px-8">
        <p className="mb-3 text-sm font-medium tracking-wide text-white/70">오늘 어디가? PREMIUM</p>
        <h1 className="mx-auto max-w-2xl font-heading text-3xl leading-snug md:text-5xl">
          검색하지 말고,
          <br />그대로 따라가세요.
        </h1>
        <p className="mx-auto mt-4 max-w-lg text-white/80">
          여행을 계획하는 시간이 아니라, 여행을 즐기는 시간을 늘려드립니다.
        </p>
        <Link
          href={isSubscribed ? "/ai-planner" : "/subscribe"}
          className="mt-8 inline-block rounded-full bg-white px-8 py-3.5 text-sm font-semibold text-brand-700 shadow-lg transition hover:bg-cream-50"
        >
          {isSubscribed ? "AI 코스 생성기 사용하기" : "월 9,900원으로 시작하기"}
        </Link>
      </section>

      <section className="mx-auto max-w-5xl px-4 py-14 md:px-6 lg:px-8">
        <h2 className="mb-2 text-center font-heading text-2xl text-brand-800 md:text-3xl">
          프리미엄이 되면 달라지는 것들
        </h2>
        <p className="mb-10 text-center text-brand-900/50">
          AI는 여행 정보를 나열하지 않아요. 당신의 상황에 맞는 하루를 만들어드려요.
        </p>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f) => (
            <div
              key={f.title}
              className="relative rounded-2xl border border-brand-100 bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
            >
              <span
                className={`absolute right-4 top-4 rounded-full px-2.5 py-1 text-[11px] font-medium ${
                  f.live ? "bg-green-50 text-green-700" : "bg-brand-50 text-brand-600"
                }`}
              >
                {f.live ? "지금 이용 가능" : "출시 예정"}
              </span>
              <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-brand-100 text-brand-700">
                <f.icon size={22} />
              </div>
              <h3 className="mb-1.5 font-heading text-lg text-gray-900">{f.title}</h3>
              <p className="text-sm leading-relaxed text-gray-500">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-xl px-4 pb-20 md:px-6 lg:px-8">
        <div className="rounded-3xl border border-brand-200 bg-white p-8 text-center shadow-sm">
          <p className="mb-1 text-sm font-medium text-brand-600">프리미엄 멤버십</p>
          <p className="mb-4 font-heading text-4xl text-brand-800">
            월 9,900원
          </p>
          <p className="mb-6 text-sm text-brand-900/50">언제든 해지할 수 있어요. 약정이나 위약금이 없어요.</p>
          <Link
            href={isSubscribed ? "/ai-planner" : "/subscribe"}
            className="block w-full rounded-xl bg-brand-600 py-3.5 text-sm font-semibold text-white transition hover:bg-brand-700"
          >
            {isSubscribed ? "AI 코스 생성기 사용하러 가기" : "지금 구독하기"}
          </Link>
        </div>
      </section>

      <Footer />
    </div>
  );
}
