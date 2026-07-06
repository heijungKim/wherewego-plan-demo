"use client";

import { useState } from "react";
import type { AdminSubscriptionRow, SubscriptionStatus } from "@/lib/subscription";

const STATUS_LABEL: Record<SubscriptionStatus, string> = {
  inactive: "미구독",
  active: "구독중",
  past_due: "결제 실패",
  cancelled: "해지됨",
};

const STATUS_CLASS: Record<SubscriptionStatus, string> = {
  inactive: "bg-gray-100 text-gray-500",
  active: "bg-green-50 text-green-700",
  past_due: "bg-red-50 text-red-600",
  cancelled: "bg-gray-100 text-gray-500",
};

function formatDate(value: string | null): string {
  return value ? new Date(value).toLocaleDateString("ko-KR") : "-";
}

export default function SubscriptionAdminList({ initialRows }: { initialRows: AdminSubscriptionRow[] }) {
  const [rows] = useState(initialRows);
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<{ charged: number; failed: number } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const activeCount = rows.filter((r) => r.status === "active").length;
  const monthlyRevenue = rows
    .filter((r) => r.status === "active")
    .reduce((sum, r) => sum + r.planAmount, 0);

  async function runBilling() {
    setRunning(true);
    setError(null);
    setResult(null);
    const res = await fetch("/api/admin/subscriptions/run-billing", { method: "POST" });
    setRunning(false);

    if (!res.ok) {
      const data = await res.json().catch(() => null);
      setError(data?.error ?? "실행에 실패했어요.");
      return;
    }
    const data = await res.json();
    setResult({ charged: data.charged, failed: data.failed });
  }

  return (
    <div>
      <h1 className="mb-2 font-heading text-2xl text-brand-800 md:text-3xl">구독 관리</h1>
      <p className="mb-6 text-brand-900/60">
        구독중 {activeCount}명 · 예상 월 매출 {monthlyRevenue.toLocaleString()}원
      </p>

      <div className="mb-6 rounded-2xl border border-brand-100 bg-white p-5">
        <p className="mb-2 text-sm text-brand-900/60">
          결제 예정일이 지난 구독을 지금 바로 청구해요. 실제 배포 후에는 매일 자동 실행되도록 스케줄러(예:
          Vercel Cron)에서 <code className="rounded bg-brand-50 px-1">/api/cron/charge-subscriptions</code>를
          호출하도록 연결하세요.
        </p>
        <button
          onClick={runBilling}
          disabled={running}
          className="rounded-xl bg-brand-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-brand-700 disabled:opacity-50"
        >
          {running ? "실행 중..." : "지금 청구 실행"}
        </button>
        {result && (
          <p className="mt-2 text-sm text-brand-700">
            성공 {result.charged}건, 실패 {result.failed}건
          </p>
        )}
        {error && <p className="mt-2 text-sm text-red-500">{error}</p>}
      </div>

      <div className="flex flex-col gap-3">
        {rows.map((row) => (
          <div key={row.userId} className="rounded-2xl border border-brand-100 bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-medium text-gray-900">{row.email ?? row.userId}</p>
                <p className="mt-1 text-xs text-brand-900/40">
                  {row.planAmount.toLocaleString()}원 · 다음 결제일 {formatDate(row.nextBillingAt)}
                </p>
              </div>
              <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium ${STATUS_CLASS[row.status]}`}>
                {STATUS_LABEL[row.status]}
              </span>
            </div>
          </div>
        ))}
        {rows.length === 0 && <p className="text-sm text-brand-900/40">아직 구독한 사용자가 없어요.</p>}
      </div>
    </div>
  );
}
