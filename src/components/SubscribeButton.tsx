"use client";

import { useEffect, useState } from "react";

declare global {
  interface Window {
    TossPayments?: (clientKey: string) => {
      payment: (options: { customerKey: string }) => {
        requestBillingAuth: (options: {
          method: "CARD";
          successUrl: string;
          failUrl: string;
          customerEmail?: string;
        }) => Promise<void>;
      };
    };
  }
}

const TOSS_SDK_URL = "https://js.tosspayments.com/v2/standard";

export default function SubscribeButton({
  clientKey,
  userId,
  userEmail,
}: {
  clientKey: string;
  userId: string;
  userEmail: string | null;
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (document.getElementById("toss-payments-sdk")) return;
    const script = document.createElement("script");
    script.id = "toss-payments-sdk";
    script.src = TOSS_SDK_URL;
    document.head.appendChild(script);
  }, []);

  async function start() {
    setError(null);
    if (!window.TossPayments) {
      setError("결제 모듈을 불러오는 중이에요. 잠시 후 다시 시도해주세요.");
      return;
    }

    setLoading(true);
    try {
      const tossPayments = window.TossPayments(clientKey);
      const payment = tossPayments.payment({ customerKey: userId });
      await payment.requestBillingAuth({
        method: "CARD",
        successUrl: `${window.location.origin}/api/subscribe/callback`,
        failUrl: `${window.location.origin}/subscribe?error=카드_등록에_실패했어요`,
        customerEmail: userEmail ?? undefined,
      });
    } catch (err) {
      setLoading(false);
      setError(err instanceof Error ? err.message : "결제 요청에 실패했어요.");
    }
  }

  return (
    <div>
      <button
        onClick={start}
        disabled={loading}
        className="w-full rounded-xl bg-brand-600 py-3 text-sm font-medium text-white transition hover:bg-brand-700 disabled:opacity-50"
      >
        {loading ? "결제창으로 이동 중..." : "구독 시작하기 (월 9,900원)"}
      </button>
      {error && <p className="mt-2 text-sm text-red-500">{error}</p>}
    </div>
  );
}
