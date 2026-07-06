import { Suspense } from "react";
import Link from "next/link";
import { ShieldCheck, UserRound } from "lucide-react";
import LogoutButton from "./LogoutButton";
import SearchBar from "./SearchBar";
import { createClient } from "@/lib/supabase/server";

const navLinkClass =
  "rounded-full px-4 py-2 text-sm font-medium text-brand-700 transition hover:bg-brand-100 sm:text-base";

export default async function Header() {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const isAdmin = !!user?.email && user.email === process.env.ADMIN_EMAIL;

  return (
    <header className="sticky top-0 z-10 border-b border-brand-100 bg-cream-50/90 backdrop-blur">
      <div className="mx-auto flex max-w-[1600px] items-center justify-between gap-4 px-4 py-4 md:px-6 lg:px-8">
        <Link href="/home" className="shrink-0 font-heading text-xl text-brand-700">
          오늘 어디가?
        </Link>

        <Suspense fallback={<div className="hidden w-full max-w-xs sm:block" />}>
          <SearchBar />
        </Suspense>

        <nav className="flex shrink-0 items-center gap-1 sm:gap-2">
          <Link href="/trips" className={navLinkClass}>
            여행가기
          </Link>
          <Link href="/plan" className={navLinkClass}>
            계획짜기
          </Link>
          <Link href="/ai-planner" className={`${navLinkClass} flex items-center gap-1`}>
            AI 코스생성
            <span className="rounded-full bg-brand-600 px-1.5 py-0.5 text-[10px] font-bold text-white">PRO</span>
          </Link>
          <Link href="/request" className={navLinkClass}>
            여행지 추가요청
          </Link>
          <Link href="/inquiries" className={navLinkClass}>
            문의하기
          </Link>
          {user ? (
            <>
              {isAdmin && (
                <Link
                  href="/admin"
                  aria-label="관리자"
                  title="관리자"
                  className="flex h-10 w-10 items-center justify-center rounded-full text-brand-700 transition hover:bg-brand-100"
                >
                  <ShieldCheck size={20} />
                </Link>
              )}
              <Link
                href="/mypage"
                aria-label="마이페이지"
                title="마이페이지"
                className="flex h-10 w-10 items-center justify-center rounded-full text-brand-700 transition hover:bg-brand-100"
              >
                <UserRound size={20} />
              </Link>
              <LogoutButton />
            </>
          ) : (
            <Link href="/login" className={navLinkClass}>
              로그인
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}
