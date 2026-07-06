import Image from "next/image";
import { Star } from "lucide-react";
import type { Spot } from "@/types";

export default function SpotCard({ spot, rank }: { spot: Spot; rank?: number }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-brand-100 bg-white shadow-sm">
      <div className="relative aspect-[4/3] w-full bg-gray-100">
        <Image
          src={spot.image}
          alt={spot.name}
          fill
          sizes="(max-width: 768px) 50vw, 25vw"
          className="object-cover"
        />
        {rank !== undefined && (
          <span className="absolute left-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-brand-600 text-xs font-bold text-white">
            {rank}
          </span>
        )}
        <span className="absolute right-2 top-2 rounded-full bg-black/70 px-2.5 py-1 text-xs font-medium text-white">
          {spot.type}
        </span>
      </div>
      <div className="p-4">
        <h3 className="truncate text-base font-semibold text-gray-900">{spot.name}</h3>
        <p className="mt-1 line-clamp-1 text-sm text-gray-500">{spot.description}</p>
        <span className="mt-2 flex items-center gap-1 text-sm text-gray-500">
          <Star size={14} className="fill-yellow-400 text-yellow-400" />
          {spot.rating.toFixed(1)}
        </span>
      </div>
    </div>
  );
}
