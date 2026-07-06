import Image from "next/image";
import Link from "next/link";
import type { Plan } from "@/lib/plans";
import { formatRelativeTime } from "@/lib/format";
import LikeButton from "./LikeButton";
import BookmarkButton from "./BookmarkButton";

export default function PlanCard({
  plan,
  likedByMe = false,
  bookmarkedByMe = false,
  showOwnerControls = false,
}: {
  plan: Plan;
  likedByMe?: boolean;
  bookmarkedByMe?: boolean;
  showOwnerControls?: boolean;
}) {
  const cover = plan.spots[0]?.image;
  const meta = [plan.region, plan.category, plan.concept].filter(Boolean).join(" · ");
  const description = plan.description || plan.spots[0]?.description;
  const href = showOwnerControls ? `/plan?edit=${plan.id}` : `/trips/${plan.id}`;

  return (
    <div className="overflow-hidden rounded-2xl border border-brand-100 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-md">
      <Link href={href} draggable={false} className="block select-none">
        <div className="relative aspect-[4/3] w-full bg-gray-100">
          {cover && (
            <Image
              src={cover}
              alt={plan.title}
              fill
              draggable={false}
              sizes="(max-width: 768px) 50vw, 33vw"
              className="pointer-events-none object-cover"
            />
          )}
          {showOwnerControls ? (
            <span
              className={`absolute left-2 top-2 rounded-full px-2.5 py-1 text-xs font-medium text-white ${
                plan.isPublic ? "bg-brand-600" : "bg-ink-700"
              }`}
            >
              {plan.isPublic ? "공개중" : "비공개"}
            </span>
          ) : (
            <span className="absolute right-2 top-2 rounded-full bg-black/70 px-2.5 py-1 text-xs font-medium text-white">
              장소 {plan.spots.length}곳
            </span>
          )}
        </div>
        <div className="p-4">
          {meta && <p className="text-sm font-medium text-brand-600">{meta}</p>}
          <h3 className="mt-1 truncate font-heading text-base text-ink-800">{plan.title}</h3>
          {showOwnerControls ? (
            <p className="mt-1 text-xs text-gray-400">
              장소 {plan.spots.length}곳 · {formatRelativeTime(plan.createdAt)} 생성
            </p>
          ) : (
            description && <p className="mt-1 line-clamp-2 text-sm text-gray-500">{description}</p>
          )}
        </div>
      </Link>
      <div className="flex items-center justify-between border-t border-brand-50 px-4 py-3">
        <div className="flex items-center gap-3">
          <LikeButton id={plan.id} initialLiked={likedByMe} initialCount={plan.likesCount} />
          {!showOwnerControls && (
            <BookmarkButton planId={plan.id} initialBookmarked={bookmarkedByMe} />
          )}
        </div>
        {showOwnerControls ? (
          <Link
            href={`/plan?edit=${plan.id}`}
            className="text-sm font-medium text-brand-600 hover:underline"
          >
            편집하기 ›
          </Link>
        ) : (
          <span className="text-xs text-gray-400">by {plan.ownerName}</span>
        )}
      </div>
    </div>
  );
}
