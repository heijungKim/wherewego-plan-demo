import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getSetting } from "@/lib/appSettings";
import { hasPremiumAccess } from "@/lib/subscription";

// Current weather for a single point — used by the live trip mode to decide
// whether to suggest an indoor alternative for the next stop. OpenWeatherMap
// over 기상청 because it takes lat/lng directly (KMA needs a grid-cell
// nx/ny conversion for the same result).
const RAINY_CONDITIONS = new Set(["Thunderstorm", "Drizzle", "Rain", "Snow"]);

export async function POST(request: NextRequest) {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "로그인이 필요해요." }, { status: 401 });
  }
  if (!(await hasPremiumAccess())) {
    return NextResponse.json({ error: "프리미엄 구독이 필요한 기능이에요." }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const lat = body?.lat;
  const lng = body?.lng;
  if (typeof lat !== "number" || typeof lng !== "number") {
    return NextResponse.json({ error: "lat/lng required" }, { status: 400 });
  }

  const key = await getSetting("OPENWEATHER_API_KEY");
  if (!key) {
    // Fail open — a missing key shouldn't block the rest of the live trip page.
    return NextResponse.json({ isRainy: false, tempC: null, description: null });
  }

  try {
    const url =
      `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lng}` +
      `&appid=${key}&units=metric&lang=kr`;
    const res = await fetch(url);
    if (!res.ok) {
      return NextResponse.json({ isRainy: false, tempC: null, description: null });
    }
    const json = await res.json();
    const main = json?.weather?.[0]?.main;
    const description = json?.weather?.[0]?.description ?? null;
    const tempC = typeof json?.main?.temp === "number" ? Math.round(json.main.temp) : null;
    return NextResponse.json({ isRainy: RAINY_CONDITIONS.has(main), tempC, description });
  } catch (err) {
    console.error("weather: fetch failed", err);
    return NextResponse.json({ isRainy: false, tempC: null, description: null });
  }
}
