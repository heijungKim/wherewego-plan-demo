import { Quote } from "lucide-react";
import type { Review } from "@/types";

export default function ReviewLine({ review }: { review: Review }) {
  return (
    <p className="flex items-start gap-2 text-sm text-gray-500">
      <Quote size={14} className="mt-0.5 shrink-0 text-brand-300" />
      <span className="line-clamp-1">
        <span className="font-medium text-brand-700">{review.author}</span>
        <span className="mx-1 text-yellow-500">★{review.rating.toFixed(1)}</span>
        {review.content}
      </span>
    </p>
  );
}
