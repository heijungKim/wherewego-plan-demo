"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function LoginButtons() {
  const [notice, setNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function signInWith(provider: "kakao") {
    const supabase = createClient();
    await supabase.auth.signInWithOAuth({
      provider,
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
      },
    });
  }

  // TEMP: Google OAuth isn't wired up with real client credentials yet, so this
  // signs in anonymously to unblock testing the rest of the app. Swap for
  // signInWithOAuth({ provider: "google" }) once real client/secret are set.
  async function signInWithGoogleStub() {
    setLoading(true);
    const supabase = createClient();
    const { error } = await supabase.auth.signInAnonymously();
    setLoading(false);

    if (error) {
      setNotice(`로그인에 실패했어요: ${error.message}`);
      return;
    }
    window.location.assign("/home");
  }

  return (
    <div className="flex w-full flex-col gap-3">
      <button
        onClick={signInWithGoogleStub}
        disabled={loading}
        className="flex w-full items-center justify-center gap-2 rounded-xl border border-brand-200 bg-white py-3 font-medium text-gray-700 shadow-sm transition hover:bg-cream-100 disabled:opacity-50"
      >
        {loading ? "로그인 중..." : "Google로 시작하기"}
      </button>
      <button
        onClick={() => signInWith("kakao")}
        className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#FEE500] py-3 font-medium text-[#191600] shadow-sm transition hover:opacity-90"
      >
        카카오로 시작하기
      </button>
      <button
        onClick={() => setNotice("네이버 로그인은 준비 중입니다. 곧 만나요!")}
        className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#03C75A] py-3 font-medium text-white shadow-sm transition hover:opacity-90"
      >
        네이버로 시작하기
      </button>
      {notice && (
        <p className="text-center text-sm text-brand-700">{notice}</p>
      )}
    </div>
  );
}
