import { Heart, MapPin, UserRound } from "lucide-react";
import type { CreatorProfile } from "@/lib/profile";

export default function CreatorBanner({ creator }: { creator: CreatorProfile }) {
  return (
    <div className="mb-8 flex items-center gap-5 rounded-2xl border border-brand-100 bg-white p-6 shadow-sm">
      <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-brand-100 text-brand-600">
        <UserRound size={30} />
      </div>
      <div>
        <p className="font-heading text-lg text-brand-800">{creator.name}</p>
        <div className="mt-1 flex flex-wrap items-center gap-4 text-sm text-brand-900/60">
          <span className="flex items-center gap-1">
            <MapPin size={15} />
            공유한 코스 {creator.publishedCount}개
          </span>
          <span className="flex items-center gap-1">
            <Heart size={15} />
            받은 좋아요 {creator.totalLikes.toLocaleString()}개
          </span>
        </div>
      </div>
    </div>
  );
}
