"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import clsx from "clsx";
import { useSwipe } from "@/lib/useSwipe";
import { MOOD_THEME, type TimeMood } from "@/lib/mood";

const SLIDES = [
  "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1920&q=80",
  "https://images.unsplash.com/photo-1499678329028-101435549a4e?auto=format&fit=crop&w=1920&q=80",
  "https://images.unsplash.com/photo-1465101162946-4377e57745c3?auto=format&fit=crop&w=1920&q=80",
  "https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?auto=format&fit=crop&w=1920&q=80",
  "https://images.unsplash.com/photo-1500534623283-312aade485b7?auto=format&fit=crop&w=1920&q=80",
];

export default function LoginBackgroundSlideshow({ mood }: { mood: TimeMood }) {
  const [index, setIndex] = useState(0);
  const theme = MOOD_THEME[mood];

  useEffect(() => {
    const timer = setInterval(() => {
      setIndex((prev) => (prev + 1) % SLIDES.length);
    }, 5000);
    return () => clearInterval(timer);
  }, []);

  const goNext = () => setIndex((prev) => (prev + 1) % SLIDES.length);
  const goPrev = () => setIndex((prev) => (prev - 1 + SLIDES.length) % SLIDES.length);
  const swipeHandlers = useSwipe(goNext, goPrev);

  return (
    <div
      className="fixed inset-0 -z-10 touch-pan-y select-none overflow-hidden bg-gray-900"
      {...swipeHandlers}
    >
      {SLIDES.map((src, i) => (
        <div
          key={src}
          className="absolute inset-0 transition-opacity duration-[1500ms] ease-in-out"
          style={{ opacity: i === index ? 1 : 0 }}
        >
          <Image
            src={src}
            alt=""
            fill
            priority={i === 0}
            sizes="100vw"
            draggable={false}
            className="pointer-events-none object-cover"
          />
        </div>
      ))}
      <div className={clsx("absolute inset-0 bg-gradient-to-r", theme.overlay)} />
      <span
        className={clsx(
          "absolute left-4 top-4 flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold text-white md:left-6 md:top-6",
          theme.badge
        )}
      >
        {theme.emoji} {theme.tagline}
      </span>
    </div>
  );
}
