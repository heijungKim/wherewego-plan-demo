import { NextRequest, NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { createClient } from "@/lib/supabase/server";
import { getSetting } from "@/lib/appSettings";
import { hasPremiumAccess } from "@/lib/subscription";
import type { Spot } from "@/types";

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

// The premium "AI 여행 코스 생성기": per the product principle, the AI does not
// invent a course — our system first narrows down real candidate spots from
// the DB, and Claude only selects + orders + explains from that real list
// (enforced via a JSON schema enum of candidate IDs, so a hallucinated place
// can never come back). Keeps AI cost low and every result grounded in data
// we actually have.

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
  const { region, concept, category, stopCount } = body ?? {};
  if (typeof region !== "string" || !region) {
    return NextResponse.json({ error: "region required" }, { status: 400 });
  }
  const count = Number(stopCount) || 6;

  const { data: candidates, error: candidatesError } = await supabase
    .from("spots")
    .select("id, course_id, name, type, region, image, description, rating, position, latitude, longitude")
    .eq("region", region)
    .order("rating", { ascending: false })
    .limit(40);

  if (candidatesError || !candidates || candidates.length === 0) {
    return NextResponse.json({ error: "이 지역에 아직 등록된 장소가 부족해요." }, { status: 404 });
  }

  const candidateIds = candidates.map((c) => c.id);
  const candidateList = candidates
    .map((c) => `- id:${c.id} | ${c.name} (${c.type}) | 평점 ${c.rating} | ${c.description}`)
    .join("\n");

  const anthropicKey = await getSetting("ANTHROPIC_API_KEY");
  const client = anthropicKey ? new Anthropic({ apiKey: anthropicKey }) : new Anthropic();

  let parsed: { title: string; description: string; spotIds: string[] };
  try {
    const response = await client.messages.create({
      model: "claude-opus-4-8",
      max_tokens: 2048,
      output_config: {
        format: {
          type: "json_schema",
          schema: {
            type: "object",
            properties: {
              title: { type: "string", description: "이 여행 코스의 짧은 제목" },
              description: { type: "string", description: "이 코스를 추천하는 이유, 2~3문장" },
              spotIds: {
                type: "array",
                items: { type: "string", enum: candidateIds },
                description: "방문 순서대로 정렬된 장소 id 목록",
              },
            },
            required: ["title", "description", "spotIds"],
            additionalProperties: false,
          },
        },
      },
      messages: [
        {
          role: "user",
          content: [
            {
              type: "text",
              text:
                `아래는 "${region}" 지역의 실제 등록된 장소 후보 목록입니다. 이 중에서만 골라서 ` +
                `${count}곳으로 구성된 하루 여행 코스를 짜주세요.\n\n` +
                `동행: ${concept ?? "미지정"}\n선호 스타일: ${category ?? "미지정"}\n\n` +
                `후보 목록:\n${candidateList}\n\n` +
                `조건: spotIds는 반드시 위 목록의 id 중에서만, 방문하기 좋은 동선 순서로 ${count}개를 골라주세요. ` +
                `동행과 선호 스타일에 맞는 이유를 description에 자연스럽게 설명해주세요.`,
            },
          ],
        },
      ],
    });

    if (response.stop_reason === "refusal") {
      return NextResponse.json({ error: "코스를 만들 수 없었어요." }, { status: 422 });
    }
    const textBlock = response.content.find((block) => block.type === "text");
    if (!textBlock || textBlock.type !== "text") {
      return NextResponse.json({ error: "결과를 받지 못했어요." }, { status: 502 });
    }
    parsed = JSON.parse(textBlock.text);
  } catch (err) {
    console.error("ai-planner: Claude request failed", err);
    return NextResponse.json({ error: "코스 생성에 실패했어요." }, { status: 502 });
  }

  const byId = new Map(candidates.map((c) => [c.id, mapSpotRow(c)]));
  const orderedSpots = parsed.spotIds.map((id) => byId.get(id)).filter((s): s is Spot => !!s);

  return NextResponse.json({ title: parsed.title, description: parsed.description, spots: orderedSpots });
}
