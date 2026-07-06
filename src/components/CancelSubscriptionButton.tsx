"use client";

import { useState } from "react";

export default function CancelSubscriptionButton() {
  const [confirming, setConfirming] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function cancel() {
    setLoading(true);
    setError(null);
    const res = await fetch("/api/subscribe/cancel", { method: "POST" });
    setLoading(false);

    if (!res.ok) {
      setError("해지에 실패했어요.");
      return;
    }
    window.location.reload();
  }

  if (!confirming) {
    return (
      <button
        onClick={() => setConfirming(true)}
        className="rounded-xl border border-red-300 px-4 py-2 text-sm font-medium text-red-500 transition hover:bg-red-50"
      >
        구독 해지
      </button>
    );
  }

  return (
    <div>
      <p className="mb-2 text-sm text-brand-900/60">해지하면 즉시 AI 코스 생성기를 이용할 수 없어요.</p>
      {error && <p className="mb-2 text-sm text-red-500">{error}</p>}
      <div className="flex gap-2">
        <button
          onClick={cancel}
          disabled={loading}
          className="rounded-xl bg-red-500 px-4 py-2 text-sm font-medium text-white transition hover:bg-red-600 disabled:opacity-50"
        >
          {loading ? "처리 중..." : "정말 해지할게요"}
        </button>
        <button
          onClick={() => setConfirming(false)}
          className="rounded-xl border border-brand-200 px-4 py-2 text-sm font-medium text-brand-700"
        >
          취소
        </button>
      </div>
    </div>
  );
}
