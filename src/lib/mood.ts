export type TimeMood = "morning" | "afternoon" | "evening";

// Weather-based theming would need an external weather API key (e.g. OpenWeatherMap) —
// not wired up yet. This only reads the time of day (Asia/Seoul).
export function getTimeMood(date: Date = new Date()): TimeMood {
  const hour = Number(
    new Intl.DateTimeFormat("en-US", {
      timeZone: "Asia/Seoul",
      hour: "numeric",
      hour12: false,
    }).format(date)
  );

  if (hour >= 5 && hour < 12) return "morning";
  if (hour >= 12 && hour < 18) return "afternoon";
  return "evening";
}

export interface MoodTheme {
  emoji: string;
  label: string;
  tagline: string;
  labelText: string;
  badge: string;
  ctaGradient: string;
  overlay: string;
}

export const MOOD_THEME: Record<TimeMood, MoodTheme> = {
  morning: {
    emoji: "☀️",
    label: "Morning Fresh",
    tagline: "상쾌한 아침, 가볍게 나서볼까요",
    labelText: "text-teal-100",
    badge: "bg-teal-500",
    ctaGradient: "from-teal-500 via-cyan-500 to-ink-800",
    overlay: "from-teal-900/85 via-teal-800/25 to-transparent",
  },
  afternoon: {
    emoji: "🌤️",
    label: "Afternoon Haze",
    tagline: "나른한 오후, 여유롭게 걸어볼까요",
    labelText: "text-amber-100",
    badge: "bg-amber-500",
    ctaGradient: "from-amber-500 via-orange-500 to-ink-800",
    overlay: "from-amber-900/80 via-amber-800/25 to-transparent",
  },
  evening: {
    emoji: "🌙",
    label: "Evening Mood",
    tagline: "감성적인 저녁, 노을을 따라가볼까요",
    labelText: "text-indigo-100",
    badge: "bg-indigo-600",
    ctaGradient: "from-indigo-600 via-purple-600 to-ink-900",
    overlay: "from-indigo-950/85 via-purple-900/30 to-transparent",
  },
};
