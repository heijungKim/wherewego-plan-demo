import Link from "next/link";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import SubscribeButton from "@/components/SubscribeButton";
import CancelSubscriptionButton from "@/components/CancelSubscriptionButton";
import { createClient } from "@/lib/supabase/server";
import { getMySubscription, getTossClientKey } from "@/lib/subscription";

export const dynamic = "force-dynamic";

export default async function SubscribePage({
  searchParams,
}: {
  searchParams: { success?: string; error?: string };
}) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const subscription = await getMySubscription();
  const clientKey = await getTossClientKey();

  const isActive = subscription?.status === "active";

  return (
    <div className="min-h-screen bg-cream-100">
      <Header />
      <div className="mx-auto max-w-xl px-4 py-10 md:px-6 lg:px-8">
        <h1 className="mb-2 font-heading text-2xl text-brand-800 md:text-3xl">프리미엄 구독</h1>
        <p className="mb-2 text-brand-900/60">
          몇 가지 질문에 답하면 AI가 실제 등록된 장소들로 나만의 여행 코스 하나를 완성해드려요.
        </p>
        <Link href="/premium" className="mb-6 inline-block text-sm text-brand-600 hover:underline">
          전체 혜택 자세히 보기 →
        </Link>

        <div className="rounded-2xl border border-brand-100 bg-white p-6 shadow-sm">
          <p className="mb-1 font-heading text-xl text-brand-800">월 9,900원</p>
          <ul className="mb-4 flex flex-col gap-1 text-sm text-brand-900/70">
            <li>· AI 여행 코스 생성기 무제한 이용</li>
            <li>· 몇 가지 질문으로 완성되는 맞춤 일정</li>
          </ul>

          {searchParams?.success && <p className="mb-3 text-sm text-green-600">구독이 시작됐어요!</p>}
          {searchParams?.error && (
            <p className="mb-3 text-sm text-red-500">문제가 발생했어요: {searchParams.error}</p>
          )}

          {!user ? (
            <p className="text-sm text-brand-900/60">로그인 후 구독할 수 있어요.</p>
          ) : isActive ? (
            <div>
              <p className="mb-3 text-sm text-brand-700">
                구독 중이에요. 다음 결제일:{" "}
                {subscription?.nextBillingAt
                  ? new Date(subscription.nextBillingAt).toLocaleDateString("ko-KR")
                  : "-"}
              </p>
              <CancelSubscriptionButton />
            </div>
          ) : !clientKey ? (
            <p className="text-sm text-red-500">아직 결제 기능이 설정되지 않았어요. 관리자에게 문의해주세요.</p>
          ) : (
            <SubscribeButton clientKey={clientKey} userId={user.id} userEmail={user.email ?? null} />
          )}
        </div>
      </div>
      <Footer />
    </div>
  );
}
