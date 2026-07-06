import Link from "next/link";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import AIPlannerForm from "@/components/AIPlannerForm";
import { createClient } from "@/lib/supabase/server";
import { hasPremiumAccess } from "@/lib/subscription";

export const dynamic = "force-dynamic";

export default async function AIPlannerPage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const isSubscribed = user ? await hasPremiumAccess() : false;

  return (
    <div className="min-h-screen bg-cream-100">
      <Header />
      <div className="mx-auto max-w-2xl px-4 py-10 md:px-6 lg:px-8">
        {!user ? (
          <p className="rounded-2xl border border-brand-100 bg-white p-6 text-sm text-brand-900/60">
            <Link href="/login" className="font-medium text-brand-600 hover:underline">
              로그인
            </Link>
            하면 AI 여행 코스 생성기를 사용할 수 있어요.
          </p>
        ) : !isSubscribed ? (
          <div className="rounded-2xl border border-brand-100 bg-white p-6">
            <h1 className="mb-2 font-heading text-2xl text-brand-800">AI 여행 코스 생성기</h1>
            <p className="mb-4 text-sm text-brand-900/60">
              프리미엄 구독자만 사용할 수 있는 기능이에요. 몇 가지 질문에 답하면 실제 등록된 장소들로
              나만의 여행 코스를 바로 만들어드려요.
            </p>
            <Link
              href="/premium"
              className="inline-block rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-brand-700"
            >
              구독하고 사용하기
            </Link>
          </div>
        ) : (
          <AIPlannerForm userId={user.id} />
        )}
      </div>
      <Footer />
    </div>
  );
}
