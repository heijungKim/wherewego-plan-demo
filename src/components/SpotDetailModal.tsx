"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight, MapPin, Plus, Sparkles, Star, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { distanceKm } from "@/lib/geo";
import type { Review, Spot } from "@/types";
import KakaoMap from "./KakaoMap";

interface Highlight {
  category: string;
  item: string;
}

function mapReviewRow(row: any): Review {
  return {
    id: row.id,
    courseId: row.course_id,
    spotId: row.spot_id,
    author: row.author,
    rating: Number(row.rating),
    content: row.content,
  };
}

function mapSpotRow(row: any): Spot {
  return {
    id: row.id,
    courseId: row.course_id,
    name: row.name,
    type: row.type,
    region: row.region,
    image: row.image,
    description: row.description,
    rating: Number(row.rating),
    position: row.position,
    latitude: row.latitude === null ? null : Number(row.latitude),
    longitude: row.longitude === null ? null : Number(row.longitude),
  };
}

export default function SpotDetailModal({
  spot,
  added,
  onToggle,
  onClose,
  onSelectSpot,
}: {
  spot: Spot;
  added: boolean;
  onToggle: () => void;
  onClose: () => void;
  onSelectSpot?: (spot: Spot) => void;
}) {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loadingReviews, setLoadingReviews] = useState(true);
  const [images, setImages] = useState<string[]>([spot.image]);
  const [slide, setSlide] = useState(0);
  const [nearby, setNearby] = useState<(Spot & { distanceKm: number })[]>([]);
  const [loadingNearby, setLoadingNearby] = useState(true);
  const [highlights, setHighlights] = useState<Highlight[]>([]);
  const [loadingHighlights, setLoadingHighlights] = useState(true);

  // Keep a stable array reference for KakaoMap so its render effect doesn't
  // re-fire (and re-create the map) on every unrelated state update here
  // (reviews/images/nearby all resolve asynchronously after mount).
  const mapSpots = useMemo(() => [spot], [spot.id]);

  useEffect(() => {
    document.body.style.overflow = "hidden";
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [onClose]);

  useEffect(() => {
    setSlide(0);
    setImages([spot.image]);
    const supabase = createClient();
    supabase
      .from("spot_images")
      .select("url")
      .eq("spot_id", spot.id)
      .order("position", { ascending: true })
      .then(({ data }) => {
        const gallery = (data ?? []).map((row: any) => row.url as string);
        setImages(gallery.length > 0 ? Array.from(new Set([spot.image, ...gallery])) : [spot.image]);
      });
  }, [spot.id, spot.image]);

  useEffect(() => {
    setLoadingReviews(true);
    const supabase = createClient();
    supabase
      .from("reviews")
      .select("*")
      .eq("spot_id", spot.id)
      .order("rating", { ascending: false })
      .then(({ data }) => {
        setReviews((data ?? []).map(mapReviewRow));
        setLoadingReviews(false);
      });
  }, [spot.id]);

  useEffect(() => {
    setLoadingHighlights(true);
    const supabase = createClient();
    supabase
      .from("spot_highlights")
      .select("category, item")
      .eq("spot_id", spot.id)
      .order("position", { ascending: true })
      .then(({ data }) => {
        setHighlights((data ?? []) as Highlight[]);
        setLoadingHighlights(false);
      });
  }, [spot.id]);

  useEffect(() => {
    setLoadingNearby(true);
    const supabase = createClient();
    supabase
      .from("spots")
      .select("*")
      .eq("region", spot.region)
      .neq("id", spot.id)
      .then(({ data }) => {
        const ranked = (data ?? [])
          .map(mapSpotRow)
          .map((s) => ({ ...s, distanceKm: distanceKm(spot, s) }))
          .sort((a, b) => a.distanceKm - b.distanceKm || b.rating - a.rating)
          .slice(0, 6);
        setNearby(ranked);
        setLoadingNearby(false);
      });
  }, [spot.id, spot.region]);

  function prevSlide() {
    setSlide((i) => (i - 1 + images.length) % images.length);
  }
  function nextSlide() {
    setSlide((i) => (i + 1) % images.length);
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onClick={onClose}
    >
      <div
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative aspect-[16/9] w-full bg-gray-100">
          <Image src={images[slide]} alt={spot.name} fill sizes="512px" className="object-cover" />
          <button
            onClick={onClose}
            aria-label="닫기"
            className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-black/60 text-white transition hover:bg-black/80"
          >
            <X size={18} />
          </button>
          <span className="absolute left-3 top-3 rounded-full bg-black/70 px-2.5 py-1 text-xs font-medium text-white">
            {spot.type}
          </span>

          {images.length > 1 && (
            <>
              <button
                onClick={prevSlide}
                aria-label="이전 사진"
                className="absolute left-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-black/50 text-white transition hover:bg-black/70"
              >
                <ChevronLeft size={18} />
              </button>
              <button
                onClick={nextSlide}
                aria-label="다음 사진"
                className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-black/50 text-white transition hover:bg-black/70"
              >
                <ChevronRight size={18} />
              </button>
              <div className="absolute bottom-2 left-1/2 flex -translate-x-1/2 gap-1.5">
                {images.map((_, i) => (
                  <button
                    key={i}
                    onClick={() => setSlide(i)}
                    aria-label={`${i + 1}번째 사진`}
                    className={`h-1.5 w-1.5 rounded-full transition ${
                      i === slide ? "bg-white" : "bg-white/40"
                    }`}
                  />
                ))}
              </div>
            </>
          )}
        </div>

        <div className="p-6">
          <p className="text-sm font-medium text-brand-600">{spot.region}</p>
          <h2 className="mt-1 font-heading text-xl text-gray-900">{spot.name}</h2>
          <span className="mt-2 flex items-center gap-1 text-sm text-gray-500">
            <Star size={14} className="fill-yellow-400 text-yellow-400" />
            {spot.rating.toFixed(1)}
          </span>

          <div className="mt-4 flex items-start gap-2 text-sm text-gray-600">
            <MapPin size={16} className="mt-0.5 shrink-0 text-brand-500" />
            <span>{spot.description}</span>
          </div>

          <div className="mt-4">
            <KakaoMap spots={mapSpots} />
          </div>

          {!loadingHighlights && highlights.length > 0 && (
            <div className="mt-4 rounded-xl bg-brand-50 p-4">
              {Object.entries(
                highlights.reduce<Record<string, string[]>>((acc, h) => {
                  (acc[h.category] ??= []).push(h.item);
                  return acc;
                }, {})
              ).map(([category, items]) => (
                <div key={category} className="mb-3 last:mb-0">
                  <h4 className="flex items-center gap-1.5 text-sm font-semibold text-brand-800">
                    <Sparkles size={14} className="text-brand-600" />이 장소의 {category}
                  </h4>
                  <ul className="mt-2 flex flex-col gap-1.5">
                    {items.map((text, idx) => (
                      <li key={idx} className="flex items-start gap-2 text-sm text-gray-700">
                        <span className="mt-0.5 flex h-5 w-9 shrink-0 items-center justify-center rounded-full bg-brand-600 text-[11px] font-bold text-white">
                          {category === "인기 메뉴" ? `TOP ${idx + 1}` : "·"}
                        </span>
                        <span>{text}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}

          <button
            onClick={onToggle}
            className={`mt-5 flex w-full items-center justify-center gap-1.5 rounded-xl py-2.5 text-sm font-medium transition ${
              added ? "bg-brand-100 text-brand-700" : "bg-brand-600 text-white hover:bg-brand-700"
            }`}
          >
            {added ? (
              <>
                <X size={16} /> 담기 취소
              </>
            ) : (
              <>
                <Plus size={16} /> 담기
              </>
            )}
          </button>

          <hr className="my-6 border-brand-100" />

          <h3 className="font-heading text-base text-gray-900">
            리뷰 {reviews.length > 0 ? reviews.length : ""}
          </h3>
          {loadingReviews && <p className="mt-2 text-sm text-brand-900/40">불러오는 중...</p>}
          {!loadingReviews && reviews.length === 0 && (
            <p className="mt-2 text-sm text-brand-900/40">아직 등록된 리뷰가 없어요.</p>
          )}
          <div className="mt-3 flex flex-col gap-4">
            {reviews.map((review) => (
              <div key={review.id}>
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-gray-800">{review.author}</span>
                  <span className="flex items-center gap-1 text-xs text-gray-500">
                    <Star size={12} className="fill-yellow-400 text-yellow-400" />
                    {review.rating.toFixed(1)}
                  </span>
                </div>
                <p className="mt-1 text-sm text-gray-600">{review.content}</p>
              </div>
            ))}
          </div>

          <hr className="my-6 border-brand-100" />

          <h3 className="font-heading text-base text-gray-900">이 근처 추천 장소</h3>
          {loadingNearby && <p className="mt-2 text-sm text-brand-900/40">불러오는 중...</p>}
          {!loadingNearby && nearby.length === 0 && (
            <p className="mt-2 text-sm text-brand-900/40">근처에 추천할 장소가 없어요.</p>
          )}
          <div className="mt-3 flex gap-3 overflow-x-auto pb-1">
            {nearby.map((n) => (
              <button
                key={n.id}
                onClick={() => onSelectSpot?.(n)}
                className="flex w-32 shrink-0 flex-col overflow-hidden rounded-xl border border-brand-100 text-left transition hover:border-brand-300"
              >
                <div className="relative aspect-square w-full bg-gray-100">
                  <Image src={n.image} alt={n.name} fill sizes="128px" className="object-cover" />
                  <span className="absolute right-1 top-1 rounded-full bg-black/70 px-1.5 py-0.5 text-[10px] font-medium text-white">
                    {n.type}
                  </span>
                </div>
                <div className="p-2">
                  <p className="truncate text-xs font-medium text-gray-900">{n.name}</p>
                  <p className="mt-0.5 text-[11px] text-gray-400">
                    {Number.isFinite(n.distanceKm) ? `${n.distanceKm.toFixed(1)}km` : n.region}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
