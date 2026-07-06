import { NextRequest, NextResponse } from "next/server";
import { getSetting } from "@/lib/appSettings";

// Diagnostic-only endpoint for debugging why a Kakao Mobility / ODsay key
// isn't authenticating — returns the raw HTTP status + body from each
// provider instead of collapsing failures to null like /api/directions does.
// Not linked from the app nav; visit /dev/directions-test directly.

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const origin = body?.origin;
  const destination = body?.destination;
  const testKakao = body?.testKakao !== false;
  const testOdsay = body?.testOdsay !== false;
  const kakaoKey = testKakao ? body?.kakaoKey || (await getSetting("KAKAO_REST_API_KEY")) || "" : "";
  const odsayKey = testOdsay ? body?.odsayKey || (await getSetting("ODSAY_API_KEY")) || "" : "";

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

  const kakaoUrl =
    `https://apis-navi.kakaomobility.com/v1/directions?` +
    `origin=${origin.lng},${origin.lat}&destination=${destination.lng},${destination.lat}&priority=RECOMMEND`;
  const odsayUrl =
    `https://api.odsay.com/v1/api/searchPubTransPathT?` +
    `SX=${origin.lng}&SY=${origin.lat}&EX=${destination.lng}&EY=${destination.lat}` +
    `&apiKey=${encodeURIComponent(odsayKey)}`;

  const [kakaoRes, odsayRes] = await Promise.all([
    kakaoKey
      ? fetch(kakaoUrl, { headers: { Authorization: `KakaoAK ${kakaoKey}` } })
          .then(async (r) => ({ status: r.status, ok: r.ok, body: await r.text() }))
          .catch((err) => ({ status: 0, ok: false, body: String(err) }))
      : Promise.resolve({ status: 0, ok: false, body: "(no kakao key supplied)" }),
    odsayKey
      ? fetch(odsayUrl)
          .then(async (r) => ({ status: r.status, ok: r.ok, body: await r.text() }))
          .catch((err) => ({ status: 0, ok: false, body: String(err) }))
      : Promise.resolve({ status: 0, ok: false, body: "(no odsay key supplied)" }),
  ]);

  return NextResponse.json({
    kakao: { url: kakaoUrl, ...kakaoRes },
    odsay: { url: odsayUrl, ...odsayRes },
  });
}
