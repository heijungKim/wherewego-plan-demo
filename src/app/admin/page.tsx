import Link from "next/link";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const SECTIONS = [
  { href: "/admin/spot-requests", title: "여행지 추가 요청 관리", desc: "사용자가 보낸 신규 장소 등록 요청을 검토·승인해요." },
  { href: "/admin/inquiries", title: "문의사항 관리", desc: "사용자 문의를 확인하고 답변해요." },
  { href: "/admin/subscriptions", title: "구독 관리", desc: "구독자 목록과 결제 현황을 확인해요." },
  { href: "/admin/settings", title: "API 키 관리", desc: "외부 API 키를 등록·교체해요." },
];

export default async function AdminIndexPage() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const isAdmin = !!user?.email && user.email === process.env.ADMIN_EMAIL;

  return (
    <div className="min-h-screen bg-cream-100">
      <Header />
      <div className="mx-auto max-w-3xl px-4 py-10 md:px-6 lg:px-8">
        {isAdmin ? (
          <>
            <h1 className="mb-6 font-heading text-2xl text-brand-800 md:text-3xl">관리자</h1>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {SECTIONS.map((s) => (
                <Link
                  key={s.href}
                  href={s.href}
                  className="rounded-2xl border border-brand-100 bg-white p-5 shadow-sm transition hover:border-brand-300"
                >
                  <p className="font-medium text-gray-900">{s.title}</p>
                  <p className="mt-1 text-sm text-brand-900/50">{s.desc}</p>
                </Link>
              ))}
            </div>
          </>
        ) : (
          <p className="text-sm text-brand-900/60">이 페이지에 접근할 권한이 없어요.</p>
        )}
      </div>
      <Footer />
    </div>
  );
}
