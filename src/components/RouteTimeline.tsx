import Image from "next/image";
import { Star } from "lucide-react";
import type { RouteStop } from "@/lib/courses";
import ReviewLine from "./ReviewLine";

export default function RouteTimeline({ stops }: { stops: RouteStop[] }) {
  if (stops.length === 0) {
    return <p className="text-sm text-brand-900/40">아직 등록된 루트 정보가 없어요.</p>;
  }

  return (
    <ol className="flex flex-col">
      {stops.map((stop, idx) => (
        <li key={stop.id} className="flex gap-5">
          <div className="flex flex-col items-center">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-600 font-heading text-base text-white">
              {idx + 1}
            </span>
            {idx < stops.length - 1 && <span className="mt-1 w-px flex-1 bg-brand-200" />}
          </div>

          <div className="flex flex-1 gap-4 pb-10">
            <div className="relative aspect-square w-24 shrink-0 overflow-hidden rounded-xl bg-gray-100 sm:w-32">
              <Image
                src={stop.image}
                alt={stop.name}
                fill
                sizes="128px"
                className="object-cover"
              />
            </div>
            <div className="flex-1">
              <span className="rounded-full bg-brand-50 px-2.5 py-1 text-xs font-medium text-brand-700">
                {stop.type}
              </span>
              <h3 className="mt-2 font-heading text-lg text-gray-900">{stop.name}</h3>
              <p className="mt-1 text-sm text-gray-500">{stop.description}</p>
              <span className="mt-2 flex items-center gap-1 text-sm text-gray-500">
                <Star size={14} className="fill-yellow-400 text-yellow-400" />
                {stop.rating.toFixed(1)}
              </span>

              {stop.reviews.length > 0 && (
                <div className="mt-3 flex flex-col gap-1.5 border-t border-brand-50 pt-3">
                  {stop.reviews.map((review) => (
                    <ReviewLine key={review.id} review={review} />
                  ))}
                </div>
              )}
            </div>
          </div>
        </li>
      ))}
    </ol>
  );
}
