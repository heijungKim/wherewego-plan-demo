import { NextRequest, NextResponse } from "next/server";
import { getSetting } from "@/lib/appSettings";

// Real point-to-point travel time for the 계획짜기 route timeline: car via
// Kakao Mobility's directions API, public transit via ODsay. Keys can be set
// via /admin/settings or .env.local — see getSetting().
// Kakao Mobility 길찾기 REST key: Kakao Developers > 내 애플리케이션 > 앱 키 > REST API 키
//   (the app also needs "카카오모빌리티" product activated for the app).
// ODsay 길찾기 key: https://lab.odsay.com > 회원가입 > 개발 가이드 > API 인증키 발급.

interface DirectionsResult {
  distanceKm: number;
  durationMin: number;
}

interface Point {
  lat: number;
  lng: number;
}

async function fetchCarDirections(origin: Point, destination: Point): Promise<DirectionsResult | null> {
  const key = await getSetting("KAKAO_REST_API_KEY");
  if (!key) return null;

  const url =
    `https://apis-navi.kakaomobility.com/v1/directions?` +
    `origin=${origin.lng},${origin.lat}&destination=${destination.lng},${destination.lat}&priority=RECOMMEND`;

  try {
    const res = await fetch(url, { headers: { Authorization: `KakaoAK ${key}` } });
    if (!res.ok) {
      console.error(`Kakao Mobility directions failed: ${res.status} ${await res.text()}`);
      return null;
    }
    const json = await res.json();
    const summary = json?.routes?.[0]?.summary;
    if (!summary || typeof summary.distance !== "number" || typeof summary.duration !== "number") {
      return null;
    }
    return { distanceKm: summary.distance / 1000, durationMin: summary.duration / 60 };
  } catch (err) {
    console.error("Kakao Mobility directions error:", err);
    return null;
  }
}

async function fetchTransitDirections(origin: Point, destination: Point): Promise<DirectionsResult | null> {
  const key = await getSetting("ODSAY_API_KEY");
  if (!key) return null;

  const url =
    `https://api.odsay.com/v1/api/searchPubTransPathT?` +
    `SX=${origin.lng}&SY=${origin.lat}&EX=${destination.lng}&EY=${destination.lat}` +
    `&apiKey=${encodeURIComponent(key)}`;

  try {
    const res = await fetch(url);
    if (!res.ok) {
      console.error(`ODsay directions failed: ${res.status} ${await res.text()}`);
      return null;
    }
    const json = await res.json();
    if (json?.error) {
      console.error("ODsay directions error:", json.error);
      return null;
    }
    const paths = json?.result?.path;
    if (!Array.isArray(paths) || paths.length === 0) return null;

    // Paths aren't guaranteed sorted — pick the fastest option.
    const fastest = paths.reduce((best: any, p: any) =>
      !best || p.info.totalTime < best.info.totalTime ? p : best
    , null);
    if (!fastest?.info) return null;

    return {
      distanceKm: (fastest.info.totalDistance ?? 0) / 1000,
      durationMin: fastest.info.totalTime,
    };
  } catch (err) {
    console.error("ODsay directions error:", err);
    return null;
  }
}

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const origin = body?.origin;
  const destination = body?.destination;

  if (
    !origin ||
    !destination ||
    typeof origin.lat !== "number" ||
    typeof origin.lng !== "number" ||
    typeof destination.lat !== "number" ||
    typeof destination.lng !== "number"
  ) {
    return NextResponse.json({ error: "origin/destination {lat,lng} required" }, { status: 400 });
  }

  const [car, transit] = await Promise.all([
    fetchCarDirections(origin, destination),
    fetchTransitDirections(origin, destination),
  ]);

  return NextResponse.json({ car, transit });
}
