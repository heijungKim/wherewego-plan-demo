import { NextRequest, NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import exifr from "exifr";
import { SPOT_CATEGORIES } from "@/lib/filters";
import { findNearbyPlace, reverseGeocode } from "@/lib/placeLookup";
import { getSetting } from "@/lib/appSettings";

// Auto-fills the 여행지 추가 요청 form from an uploaded reference photo:
// Claude vision suggests a category, description, and highlights; if the
// photo has GPS EXIF data, the category is also used as a search keyword
// against Kakao/Google/Naver's local search APIs to find the real nearby
// place name and address — vision alone can't identify a specific business,
// but "closest place of this category to where the photo was taken" can.
//
// Images are fetched server-side and sent to Claude as base64 rather than a
// URL — the upload can be a local-dev Supabase Storage URL
// (http://127.0.0.1:...) that Anthropic's servers could never reach, but this
// server can always fetch it since it's on the same network as storage.

const SUPPORTED_MEDIA_TYPES = ["image/jpeg", "image/png", "image/gif", "image/webp"] as const;
type SupportedMediaType = (typeof SUPPORTED_MEDIA_TYPES)[number];

function normalizeMediaType(contentType: string | null): SupportedMediaType {
  const type = contentType?.split(";")[0]?.trim();
  return (SUPPORTED_MEDIA_TYPES as readonly string[]).includes(type ?? "")
    ? (type as SupportedMediaType)
    : "image/jpeg";
}

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const imageUrl = body?.imageUrl;
  if (typeof imageUrl !== "string" || !imageUrl) {
    return NextResponse.json({ error: "imageUrl required" }, { status: 400 });
  }

  let imageBytes: Buffer;
  let mediaType: SupportedMediaType;
  try {
    const imageRes = await fetch(imageUrl);
    if (!imageRes.ok) throw new Error(`status ${imageRes.status}`);
    mediaType = normalizeMediaType(imageRes.headers.get("content-type"));
    imageBytes = Buffer.from(await imageRes.arrayBuffer());
  } catch (err) {
    console.error("analyze-photo: failed to fetch image", err);
    return NextResponse.json({ error: "이미지를 불러오지 못했어요." }, { status: 400 });
  }

  const anthropicKey = await getSetting("ANTHROPIC_API_KEY");
  const client = anthropicKey ? new Anthropic({ apiKey: anthropicKey }) : new Anthropic();

  let parsed: { category: string; description: string; highlights: string[] };
  try {
    const response = await client.messages.create({
      model: "claude-opus-4-8",
      max_tokens: 1024,
      output_config: {
        format: {
          type: "json_schema",
          schema: {
            type: "object",
            properties: {
              category: { type: "string", enum: [...SPOT_CATEGORIES] },
              description: { type: "string" },
              highlights: { type: "array", items: { type: "string" } },
            },
            required: ["category", "description", "highlights"],
            additionalProperties: false,
          },
        },
      },
      messages: [
        {
          role: "user",
          content: [
            { type: "image", source: { type: "base64", media_type: mediaType, data: imageBytes.toString("base64") } },
            {
              type: "text",
              text:
                "이 사진은 여행지 추가 요청에 첨부된 참고 사진입니다. 사진을 보고 한국어로 작성해주세요: " +
                "category는 주어진 목록 중 이 장소에 가장 잘 맞는 유형 하나, " +
                "description은 이 장소에 대한 간단한 설명 1~2문장, " +
                "highlights는 이 장소에서 해볼 만한 것 3가지를 짧은 문구로.",
            },
          ],
        },
      ],
    });

    if (response.stop_reason === "refusal") {
      return NextResponse.json({ error: "이 사진은 분석할 수 없어요." }, { status: 422 });
    }

    const textBlock = response.content.find((block) => block.type === "text");
    if (!textBlock || textBlock.type !== "text") {
      return NextResponse.json({ error: "분석 결과를 받지 못했어요." }, { status: 502 });
    }
    parsed = JSON.parse(textBlock.text);
  } catch (err) {
    console.error("analyze-photo: Claude request failed", err);
    return NextResponse.json({ error: "사진 분석에 실패했어요." }, { status: 502 });
  }

  // Photos without GPS EXIF (screenshots, downloaded images, GPS disabled)
  // just skip the real-place lookup — the Claude-only fields above still apply.
  let place: { name: string; address: string | null; source: string } | null = null;
  let province: string | null = null;
  let district: string | null = null;
  try {
    const gps = await exifr.gps(imageBytes);
    if (gps?.latitude && gps?.longitude) {
      const geo = await reverseGeocode(gps.latitude, gps.longitude);
      province = geo?.province ?? null;
      district = geo?.district ?? null;
      place = await findNearbyPlace(gps.latitude, gps.longitude, parsed.category, geo?.district ?? null);
    }
  } catch (err) {
    console.error("analyze-photo: place lookup failed", err);
  }

  return NextResponse.json({
    ...parsed,
    name: place?.name ?? null,
    address: place?.address ?? null,
    province,
    district,
    placeSource: place?.source ?? null,
  });
}
