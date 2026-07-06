import { Star } from "lucide-react";
import { getTopReviews } from "@/lib/courses";

export default async function RealReviewsSection() {
  const reviews = await getTopReviews(3);
  if (reviews.length === 0) return null;

  return (
    <section className="mx-auto max-w-[1600px] px-4 pt-16 md:px-6 lg:px-8">
      <div className="text-center">
        <p className="section-label mb-3 text-brand-500">Real Reviews</p>
        <h2 className="font-heading text-3xl text-ink-800 md:text-4xl">다녀온 사람들의 이야기</h2>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
        {reviews.map((review) => (
          <div key={review.id} className="rounded-2xl border border-brand-100 bg-white p-6 shadow-sm">
            <p className="font-heading text-4xl leading-none text-brand-200">&ldquo;</p>
            <p className="-mt-3 text-gray-600">{review.content}</p>
            <div className="mt-5 flex items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-100 text-sm font-semibold text-brand-700">
                {review.author[0]}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-ink-800">{review.author}</p>
                <p className="truncate text-xs text-brand-900/40">{review.courseTitle}</p>
              </div>
              <span className="ml-auto flex shrink-0 items-center gap-1 text-sm font-medium text-yellow-600">
                <Star size={14} className="fill-yellow-400 text-yellow-400" />
                {review.rating.toFixed(1)}
              </span>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
