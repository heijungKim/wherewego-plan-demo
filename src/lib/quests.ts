import type { SpotType } from "@/types";

export interface QuestTemplate {
  key: string;
  label: string;
}

// No content pipeline exists to curate a unique mission per spot (1,000+
// spots), so quests are generic templates keyed by SpotType instead.
export const QUEST_TEMPLATES: Record<SpotType, QuestTemplate[]> = {
  명소: [
    { key: "photo", label: "인생샷 찍기" },
    { key: "landmark_note", label: "이곳의 유래·이야기 하나 찾아보기" },
  ],
  맛집: [
    { key: "signature_dish", label: "대표메뉴 사진 남기기" },
    { key: "review", label: "한 줄 리뷰 남기기" },
  ],
  놀거리: [
    { key: "experience_review", label: "체험 후기 남기기" },
    { key: "photo", label: "함께한 사람과 인증샷" },
  ],
};

export function questsFor(type: SpotType): QuestTemplate[] {
  return QUEST_TEMPLATES[type] ?? [];
}
