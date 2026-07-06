"use client";

import { useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { formatRelativeTime } from "@/lib/format";
import type { Inquiry, InquiryStatus } from "@/lib/inquiries";

const inputClass =
  "w-full rounded-xl border border-brand-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500";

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

export default function InquiryForm({
  currentUserId,
  initialInquiries,
}: {
  currentUserId: string | null;
  initialInquiries: Inquiry[];
}) {
  const [inquiries, setInquiries] = useState(initialInquiries);
  const [subject, setSubject] = useState("");
  const [content, setContent] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!currentUserId) {
      setError("로그인이 필요해요.");
      return;
    }
    if (!subject.trim() || !content.trim()) {
      setError("제목과 내용을 입력해주세요.");
      return;
    }

    setSaving(true);
    const supabase = createClient();
    const { data, error: insertError } = await supabase
      .from("inquiries")
      .insert({ user_id: currentUserId, subject: subject.trim(), content: content.trim() })
      .select("id, user_id, subject, content, status, admin_reply, replied_at, created_at")
      .single();

    setSaving(false);
    if (insertError || !data) {
      setError(insertError?.message ?? "문의 등록에 실패했어요.");
      return;
    }

    const saved: Inquiry = {
      id: data.id,
      userId: data.user_id,
      subject: data.subject,
      content: data.content,
      status: data.status,
      adminReply: data.admin_reply,
      repliedAt: data.replied_at,
      createdAt: data.created_at,
    };

    setInquiries((prev) => [saved, ...prev]);
    setSubject("");
    setContent("");
  }

  return (
    <div>
      <h1 className="mb-2 font-heading text-2xl text-brand-800 md:text-3xl">문의하기</h1>
      <p className="mb-6 text-brand-900/60">궁금하거나 불편한 점을 남겨주세요. 확인하고 답변드릴게요.</p>

      {currentUserId ? (
        <form onSubmit={submit} className="mb-8 flex flex-col gap-3 rounded-2xl border border-brand-100 bg-white p-5">
          <input
            type="text"
            placeholder="제목"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            className={inputClass}
          />
          <textarea
            placeholder="문의 내용을 자세히 적어주시면 더 빨리 도와드릴 수 있어요."
            value={content}
            onChange={(e) => setContent(e.target.value)}
            rows={5}
            className={`${inputClass} resize-none`}
          />
          {error && <p className="text-sm text-red-500">{error}</p>}
          <button
            type="submit"
            disabled={saving}
            className="rounded-xl bg-brand-600 py-2.5 text-sm font-medium text-white transition hover:bg-brand-700 disabled:opacity-50"
          >
            {saving ? "등록 중..." : "문의 보내기"}
          </button>
        </form>
      ) : (
        <p className="mb-8 rounded-2xl border border-brand-100 bg-white p-5 text-sm text-brand-900/60">
          <Link href="/login" className="font-medium text-brand-600 hover:underline">
            로그인
          </Link>
          하면 문의를 남길 수 있어요.
        </p>
      )}

      {currentUserId && (
        <>
          <h2 className="mb-3 font-heading text-lg text-brand-800">내 문의 ({inquiries.length})</h2>
          <div className="flex flex-col gap-3">
            {inquiries.map((inq) => (
              <div key={inq.id} className="rounded-xl border border-brand-100 bg-white px-4 py-3">
                <div className="flex items-center justify-between gap-3">
                  <p className="truncate text-sm font-medium text-gray-900">{inq.subject}</p>
                  <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium ${STATUS_CLASS[inq.status]}`}>
                    {STATUS_LABEL[inq.status]}
                  </span>
                </div>
                <p className="mt-1 text-sm text-gray-500">{inq.content}</p>
                <p className="mt-1 text-xs text-brand-900/40">{formatRelativeTime(inq.createdAt)}</p>
                {inq.adminReply && (
                  <div className="mt-3 rounded-lg bg-brand-50 p-3 text-sm text-brand-800">
                    <p className="mb-1 text-xs font-medium text-brand-600">관리자 답변</p>
                    {inq.adminReply}
                  </div>
                )}
              </div>
            ))}
            {inquiries.length === 0 && <p className="text-sm text-brand-900/40">아직 보낸 문의가 없어요.</p>}
          </div>
        </>
      )}
    </div>
  );
}
