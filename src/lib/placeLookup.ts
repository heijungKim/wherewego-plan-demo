// Given GPS coordinates (read from a photo's EXIF data) and a rough category
// guess (from Claude's vision analysis), looks up the real nearby place name
// and address via Kakao/Google/Naver's local search APIs — a photo alone
// can't identify a specific business, but "closest place of this category to
// where the photo was taken" is a reasonable proxy. Tried in priority order
// (first with a real API key AND a result wins) since only Kakao and Google
// support geo-radius search; Naver's local search is keyword-only.
//
// Kakao: https://developers.kakao.com (REST API key, no extra product needed)
// Google: https://console.cloud.google.com — enable "Places API", needs billing
// Naver: https://developers.naver.com/apps — "검색" API, Client ID + Secret
//
// Keys are read via getSetting(), which checks /admin/settings' database
// overrides before falling back to the env vars below.

import { getSetting } from "@/lib/appSettings";

export interface PlaceCandidate {
  name: string;
  address: string | null;
  source: "kakao" | "google" | "naver";
}

export interface ReverseGeocodedAddress {
  province: string | null; // e.g. "제주특별자치도" — matches PROVINCE_NAMES
  district: string | null; // e.g. "제주시" — matches PROVINCE_DISTRICTS[province]
  roadAddress: string | null;
}

// Kakao's coord2address returns the short form ("서울", "경기", "전남") for
// region_1depth_name, not the official full name our PROVINCE_DISTRICTS keys
// use ("서울특별시", "경기도"). 광주/전남 both map to the merged province name
// (see the comment on 전남광주통합특별시 in src/lib/filters.ts).
const KAKAO_PROVINCE_TO_OFFICIAL: Record<string, string> = {
  서울: "서울특별시",
  부산: "부산광역시",
  대구: "대구광역시",
  인천: "인천광역시",
  광주: "전남광주통합특별시",
  대전: "대전광역시",
  울산: "울산광역시",
  세종: "세종특별자치시",
  경기: "경기도",
  강원: "강원특별자치도",
  충북: "충청북도",
  충남: "충청남도",
  전북: "전북특별자치도",
  전남: "전남광주통합특별시",
  경북: "경상북도",
  경남: "경상남도",
  제주: "제주특별자치도",
};

async function kakaoRequest(path: string, params: Record<string, string>) {
  const key = await getSetting("KAKAO_REST_API_KEY");
  if (!key) return null;
  const url = `https://dapi.kakao.com${path}?${new URLSearchParams(params)}`;
  const res = await fetch(url, { headers: { Authorization: `KakaoAK ${key}` } });
  if (!res.ok) {
    console.error(`Kakao local API failed: ${res.status} ${await res.text()}`);
    return null;
  }
  return res.json();
}

export async function reverseGeocode(lat: number, lng: number): Promise<ReverseGeocodedAddress | null> {
  try {
    const json = await kakaoRequest("/v2/local/geo/coord2address.json", {
      x: String(lng),
      y: String(lat),
    });
    const doc = json?.documents?.[0];
    if (!doc) return null;
    const shortProvince = doc.address?.region_1depth_name ?? null;
    return {
      province: shortProvince ? (KAKAO_PROVINCE_TO_OFFICIAL[shortProvince] ?? null) : null,
      district: doc.address?.region_2depth_name ?? null,
      roadAddress: doc.road_address?.address_name ?? doc.address?.address_name ?? null,
    };
  } catch (err) {
    console.error("reverseGeocode failed:", err);
    return null;
  }
}

async function searchKakaoLocal(lat: number, lng: number, keyword: string): Promise<PlaceCandidate | null> {
  try {
    const json = await kakaoRequest("/v2/local/search/keyword.json", {
      query: keyword,
      x: String(lng),
      y: String(lat),
      radius: "300",
      sort: "distance",
    });
    const doc = json?.documents?.[0];
    if (!doc) return null;
    return {
      name: doc.place_name,
      address: doc.road_address_name || doc.address_name || null,
      source: "kakao",
    };
  } catch (err) {
    console.error("searchKakaoLocal failed:", err);
    return null;
  }
}

async function searchGooglePlaces(lat: number, lng: number, keyword: string): Promise<PlaceCandidate | null> {
  const key = await getSetting("GOOGLE_PLACES_API_KEY");
  if (!key) return null;
  try {
    const url =
      `https://maps.googleapis.com/maps/api/place/nearbysearch/json?` +
      `location=${lat},${lng}&radius=150&keyword=${encodeURIComponent(keyword)}&key=${key}`;
    const res = await fetch(url);
    if (!res.ok) {
      console.error(`Google Places API failed: ${res.status} ${await res.text()}`);
      return null;
    }
    const json = await res.json();
    if (json.status !== "OK" && json.status !== "ZERO_RESULTS") {
      console.error(`Google Places API error status: ${json.status} ${json.error_message ?? ""}`);
    }
    const result = json?.results?.[0];
    if (!result) return null;
    return { name: result.name, address: result.vicinity ?? null, source: "google" };
  } catch (err) {
    console.error("searchGooglePlaces failed:", err);
    return null;
  }
}

async function searchNaverLocal(query: string): Promise<PlaceCandidate | null> {
  const [clientId, clientSecret] = await Promise.all([
    getSetting("NAVER_CLIENT_ID"),
    getSetting("NAVER_CLIENT_SECRET"),
  ]);
  if (!clientId || !clientSecret) return null;
  try {
    const url = `https://openapi.naver.com/v1/search/local.json?query=${encodeURIComponent(query)}&display=1`;
    const res = await fetch(url, {
      headers: { "X-Naver-Client-Id": clientId, "X-Naver-Client-Secret": clientSecret },
    });
    if (!res.ok) {
      console.error(`Naver local search failed: ${res.status} ${await res.text()}`);
      return null;
    }
    const json = await res.json();
    const item = json?.items?.[0];
    if (!item) return null;
    return {
      name: String(item.title).replace(/<[^>]+>/g, ""),
      address: item.roadAddress || item.address || null,
      source: "naver",
    };
  } catch (err) {
    console.error("searchNaverLocal failed:", err);
    return null;
  }
}

// Naver has no geo-radius filter, so it searches by region name + category
// text instead of coordinates — meaningfully less precise than Kakao/Google,
// which is why it's the last resort in the priority chain, not the first.
export async function findNearbyPlace(
  lat: number,
  lng: number,
  categoryKeyword: string,
  regionForNaver: string | null
): Promise<PlaceCandidate | null> {
  const kakao = await searchKakaoLocal(lat, lng, categoryKeyword);
  if (kakao) return kakao;

  const google = await searchGooglePlaces(lat, lng, categoryKeyword);
  if (google) return google;

  if (regionForNaver) {
    const naver = await searchNaverLocal(`${regionForNaver} ${categoryKeyword}`);
    if (naver) return naver;
  }

  return null;
}
