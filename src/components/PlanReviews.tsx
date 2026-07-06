"use client";

import { useState } from "react";
import { Star } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { formatRelativeTime } from "@/lib/format";
import type { PlanReview } from "@/lib/plans";

export default function PlanReviews({
  planId,
  initialReviews,
  currentUserId,
}: {
  planId: string;
  initialReviews: PlanReview[];
  currentUserId: string | null;
}) {
  const [reviews, setReviews] = useState(initialReviews);
  const myReview = currentUserId ? reviews.find((r) => r.userId === currentUserId) : undefined;

  const [rating, setRating] = useState(myReview?.rating ?? 5);
  const [content, setContent] = useState(myReview?.content ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const otherReviews = reviews.filter((r) => r.id !== myReview?.id);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!currentUserId) {
      setError("로그인이 필요해요.");
      return;
    }
    if (!content.trim()) {
      setError("리뷰 내용을 입력해주세요.");
      return;
    }

    setSaving(true);
    const supabase = createClient();
    const { data, error: upsertError } = await supabase
      .from("plan_reviews")
      .upsert(
        { plan_id: planId, user_id: currentUserId, rating, content },
        { onConflict: "plan_id,user_id" }
      )
      .select("id, plan_id, user_id, rating, content, created_at, updated_at")
      .single();

    setSaving(false);
    if (upsertError || !data) {
      setError(upsertError?.message ?? "리뷰 저장에 실패했어요.");
      return;
    }

    const saved: PlanReview = {
      id: data.id,
      planId: data.plan_id,
      userId: data.user_id,
      authorName: myReview?.authorName ?? "나",
      rating: Number(data.rating),
      content: data.content,
      createdAt: data.created_at,
      updatedAt: data.updated_at,
    };

    setReviews((prev) => [saved, ...prev.filter((r) => r.userId !== currentUserId)]);
  }

  async function removeMyReview() {
    if (!currentUserId || !myReview) return;
    setSaving(true);
    const supabase = createClient();
    const { error: deleteError } = await supabase
      .from("plan_reviews")
      .delete()
      .eq("plan_id", planId)
      .eq("user_id", currentUserId);

    setSaving(false);
    if (deleteError) {
      setError(deleteError.message);
      return;
    }
    setReviews((prev) => prev.filter((r) => r.userId !== currentUserId));
    setContent("");
    setRating(5);
  }

  return (
    <section>
      <h2 className="mb-6 font-heading text-2xl text-ink-800">
        여행 후기 ({reviews.length})
      </h2>

      {currentUserId && (
        <form onSubmit={submit} className="mb-8 rounded-2xl border border-brand-100 bg-white p-5">
          <p className="mb-2 text-sm font-medium text-brand-800">
            {myReview ? "내 후기 수정하기" : "이 코스는 어땠나요?"}
          </p>
          <div className="mb-3 flex gap-1">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setRating(n)}
                aria-label={`${n}점`}
                className="text-yellow-400"
              >
                <Star size={22} className={n <= rating ? "fill-yellow-400" : "fill-transparent"} />
              </button>
            ))}
          </div>
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="다녀온 코스에 대한 솔직한 후기를 남겨주세요."
            rows={3}
            className="w-full resize-none rounded-xl border border-brand-200 px-4 py-2.5 text-sm outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500"
          />
          {error && <p className="mt-2 text-sm text-red-500">{error}</p>}
          <div className="mt-3 flex gap-2">
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-brand-700 disabled:opacity-50"
            >
              {saving ? "저장 중..." : myReview ? "후기 수정" : "후기 등록"}
            </button>
            {myReview && (
              <button
                type="button"
                onClick={removeMyReview}
                disabled={saving}
                className="rounded-xl border border-brand-200 px-5 py-2.5 text-sm font-medium text-brand-700 transition hover:bg-brand-50 disabled:opacity-50"
              >
                삭제
              </button>
            )}
          </div>
        </form>
      )}

      <div className="flex flex-col gap-4">
        {myReview && <ReviewItem review={myReview} mine />}
        {otherReviews.map((review) => (
          <ReviewItem key={review.id} review={review} />
        ))}
        {reviews.length === 0 && (
          <p className="text-sm text-brand-900/40">아직 후기가 없어요. 첫 후기를 남겨보세요!</p>
        )}
      </div>
    </section>
  );
}

function ReviewItem({ review, mine = false }: { review: PlanReview; mine?: boolean }) {
  return (
    <div className="rounded-2xl border border-brand-100 bg-white p-5">
      <div className="flex items-center justify-between">
        <span className="font-medium text-brand-800">
          {review.authorName} {mine && <span className="text-xs text-brand-500">(나)</span>}
        </span>
        <span className="text-xs text-brand-900/40">{formatRelativeTime(review.createdAt)}</span>
      </div>
      <div className="mt-1 flex gap-0.5">
        {[1, 2, 3, 4, 5].map((n) => (
          <Star
            key={n}
            size={14}
            className={n <= review.rating ? "fill-yellow-400 text-yellow-400" : "text-gray-200"}
          />
        ))}
      </div>
      <p className="mt-2 text-sm text-gray-600">{review.content}</p>
    </div>
  );
}
