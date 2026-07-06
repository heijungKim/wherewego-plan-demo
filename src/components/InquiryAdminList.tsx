"use client";

import { useState } from "react";
import { formatRelativeTime } from "@/lib/format";
import type { Inquiry, InquiryStatus } from "@/lib/inquiries";

const STATUS_LABEL: Record<InquiryStatus, string> = {
  pending: "답변 대기",
  answered: "답변 완료",
  closed: "종료",
};

const STATUS_CLASS: Record<InquiryStatus, string> = {
  pending: "bg-brand-50 text-brand-700",
  answered: "bg-green-50 text-green-700",
  closed: "bg-gray-100 text-gray-500",
};

export default function InquiryAdminList({ initialInquiries }: { initialInquiries: Inquiry[] }) {
  const [inquiries, setInquiries] = useState(initialInquiries);
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function reply(id: string) {
    const adminReply = replyDrafts[id]?.trim();
    if (!adminReply) return;

    setError(null);
    setSavingId(id);
    const res = await fetch("/api/admin/inquiries", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status: "answered", adminReply }),
    });
    setSavingId(null);

    if (!res.ok) {
      const data = await res.json().catch(() => null);
      setError(data?.error ?? "처리에 실패했어요.");
      return;
    }
    setInquiries((prev) =>
      prev.map((inq) =>
        inq.id === id
          ? { ...inq, status: "answered", adminReply, repliedAt: new Date().toISOString() }
          : inq
      )
    );
    setReplyDrafts((prev) => ({ ...prev, [id]: "" }));
  }

  async function close(id: string) {
    setError(null);
    setSavingId(id);
    const res = await fetch("/api/admin/inquiries", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status: "closed" }),
    });
    setSavingId(null);

    if (!res.ok) {
      const data = await res.json().catch(() => null);
      setError(data?.error ?? "처리에 실패했어요.");
      return;
    }
    setInquiries((prev) => prev.map((inq) => (inq.id === id ? { ...inq, status: "closed" } : inq)));
  }

  return (
    <div>
      <h1 className="mb-2 font-heading text-2xl text-brand-800 md:text-3xl">문의사항 관리</h1>
      <p className="mb-6 text-brand-900/60">사용자들이 보낸 문의 {inquiries.length}건</p>

      {error && <p className="mb-4 text-sm text-red-500">{error}</p>}

      <div className="flex flex-col gap-3">
        {inquiries.map((inq) => (
          <div key={inq.id} className="rounded-2xl border border-brand-100 bg-white p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <p className="font-medium text-gray-900">{inq.subject}</p>
                <p className="mt-1 text-sm text-gray-600">{inq.content}</p>
                <p className="mt-2 text-xs text-brand-900/40">{formatRelativeTime(inq.createdAt)}</p>
                {inq.adminReply && (
                  <div className="mt-3 rounded-lg bg-brand-50 p-3 text-sm text-brand-800">
                    <p className="mb-1 text-xs font-medium text-brand-600">보낸 답변</p>
                    {inq.adminReply}
                  </div>
                )}
              </div>
              <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium ${STATUS_CLASS[inq.status]}`}>
                {STATUS_LABEL[inq.status]}
              </span>
            </div>

            {inq.status !== "closed" && (
              <div className="mt-3 flex gap-2">
                <input
                  type="text"
                  placeholder="답변 내용"
                  value={replyDrafts[inq.id] ?? ""}
                  onChange={(e) => setReplyDrafts((prev) => ({ ...prev, [inq.id]: e.target.value }))}
                  className="w-full rounded-xl border border-brand-200 bg-white px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500"
                />
                <button
                  onClick={() => reply(inq.id)}
                  disabled={savingId === inq.id || !replyDrafts[inq.id]?.trim()}
                  className="shrink-0 rounded-lg bg-brand-600 px-3 py-2 text-xs font-medium text-white transition hover:bg-brand-700 disabled:opacity-50"
                >
                  답변 등록
                </button>
                <button
                  onClick={() => close(inq.id)}
                  disabled={savingId === inq.id}
                  className="shrink-0 rounded-lg border border-brand-200 px-3 py-2 text-xs font-medium text-brand-700 transition hover:bg-brand-50 disabled:opacity-50"
                >
                  종료
                </button>
              </div>
            )}
          </div>
        ))}
        {inquiries.length === 0 && <p className="text-sm text-brand-900/40">아직 들어온 문의가 없어요.</p>}
      </div>
    </div>
  );
}
