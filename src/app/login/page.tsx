import LoginBackgroundSlideshow from "@/components/LoginBackgroundSlideshow";
import AuthPanel from "@/components/AuthPanel";
import { getTimeMood } from "@/lib/mood";

export const dynamic = "force-dynamic";

export default function LoginPage() {
  const mood = getTimeMood();

  return (
    <main className="relative flex min-h-screen items-center justify-center px-6 py-10 md:justify-end md:px-16 lg:px-24">
      <LoginBackgroundSlideshow mood={mood} />

      <div className="w-full max-w-sm rounded-3xl border border-white/50 bg-cream-50/90 p-8 shadow-2xl backdrop-blur-md">
        <div className="mb-8 text-center">
          <p className="mb-2 font-heading text-xs tracking-wide text-brand-600">
            TRAVEL ROUTE CURATION
          </p>
          <h1 className="font-heading text-3xl text-brand-800">오늘, 어디가.</h1>
          <p className="mt-2 text-sm text-brand-900/60">
            취향에 딱 맞는 여행 루트를 추천해드려요
          </p>
        </div>

        <AuthPanel />
      </div>
    </main>
  );
}
