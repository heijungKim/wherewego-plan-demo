import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import LiveTripView from "@/components/LiveTripView";
import { getPlanById, getQuestCompletions } from "@/lib/plans";
import { hasPremiumAccess } from "@/lib/subscription";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function LiveTripPage({ params }: { params: { id: string } }) {
  const plan = await getPlanById(params.id);
  if (!plan) notFound();

  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user || user.id !== plan.ownerId) {
    redirect(`/trips/${params.id}`);
  }

  const hasAccess = await hasPremiumAccess();

  return (
    <div className="min-h-screen bg-cream-100">
      <Header />
      <div className="mx-auto max-w-3xl px-4 py-10 md:px-6 lg:px-8">
        {!hasAccess ? (
          <div className="rounded-2xl border border-brand-100 bg-white p-6">
            <h1 className="mb-2 font-heading text-2xl text-brand-800">여행 진행 모드</h1>
            <p className="mb-4 text-sm text-brand-900/60">
              프리미엄 구독자만 사용할 수 있는 기능이에요. 실시간 위치, 다음 목적지 안내, 이동거리,
              진행률, 날씨 기반 대안 추천, 퀘스트를 한 화면에서 확인할 수 있어요.
            </p>
            <Link
              href="/premium"
              className="inline-block rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-brand-700"
            >
              구독하고 사용하기
            </Link>
          </div>
        ) : (
          <LiveTripView plan={plan} initialQuestCompletions={Array.from(await getQuestCompletions(plan.id))} />
        )}
      </div>
      <Footer />
    </div>
  );
}
