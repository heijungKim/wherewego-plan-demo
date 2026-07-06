import Link from "next/link";

export default function Footer() {
  return (
    <footer className="mt-20 bg-ink-700 text-ink-100">
      <div className="mx-auto max-w-[1600px] px-4 py-14 md:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-10 md:flex-row">
          <div className="max-w-sm">
            <p className="font-heading text-xl text-white">오늘, 어디가.</p>
            <p className="mt-3 text-sm leading-relaxed text-ink-200">
              여행 코스를 짜고, 다녀온 곳의 리뷰를 나누는 감성 여행 플랫폼.
            </p>
          </div>

          <div className="flex gap-16">
            <div>
              <p className="section-label mb-3 text-ink-300">둘러보기</p>
              <ul className="flex flex-col gap-2 text-sm">
                <li>
                  <Link href="/trips" className="text-ink-100 hover:text-white">
                    여행가기
                  </Link>
                </li>
                <li>
                  <Link href="/plan" className="text-ink-100 hover:text-white">
                    계획짜기
                  </Link>
                </li>
                <li>
                  <Link href="/home#most-loved" className="text-ink-100 hover:text-white">
                    TOP 10
                  </Link>
                </li>
              </ul>
            </div>
            <div>
              <p className="section-label mb-3 text-ink-300">서비스</p>
              <ul className="flex flex-col gap-2 text-sm text-ink-300">
                <li>이용약관</li>
                <li>개인정보처리방침</li>
                <li>고객센터</li>
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-12 border-t border-ink-500 pt-6 text-xs text-ink-300">
          © 2026 오늘, 어디가. All rights reserved.
        </div>
      </div>
    </footer>
  );
}
