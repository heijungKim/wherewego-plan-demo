"use client";

import { useState } from "react";
import Image from "next/image";
import { createClient } from "@/lib/supabase/client";
import { CATEGORIES, REGIONS } from "@/lib/filters";
import type { Category, Concept, Region, Spot } from "@/types";

interface PlanResult {
  title: string;
  description: string;
  spots: Spot[];
}

// AI 코스생성 전용 "동행" 질문 — 앱 전체에서 쓰는 Concept(혼자/커플/가족/친구/
// 반려동물) enum보다 여행 맥락에 맞게 더 세분화했다(가족을 성인만/아이 포함
// 으로 구분). DB의 plans.concept 컬럼은 여전히 5개 enum 값만 허용하므로,
// 계획 저장 시엔 COMPANION_TO_CONCEPT로 가장 가까운 값에 매핑한다.
const COMPANIONS = ["혼자", "우정", "연인", "가족(성인)", "가족(아이포함)"] as const;
type Companion = (typeof COMPANIONS)[number];

const COMPANION_TO_CONCEPT: Record<Companion, Concept> = {
  "혼자": "혼자",
  "우정": "친구",
  "연인": "커플",
  "가족(성인)": "가족",
  "가족(아이포함)": "가족",
};

const DURATIONS = [
  { label: "반나절 (2~3시간)", stopCount: 3 },
  { label: "하루 (6~8시간)", stopCount: 6 },
  { label: "1박 2일", stopCount: 10 },
  { label: "2박 3일 이상", stopCount: 14 },
] as const;

const QUESTIONS = ["region", "companion", "category", "duration"] as const;
type QuestionKey = (typeof QUESTIONS)[number];

const QUESTION_LABEL: Record<QuestionKey, string> = {
  region: "어디로 떠나고 싶으세요?",
  companion: "누구와 함께 가나요?",
  category: "어떤 느낌의 여행을 원하세요?",
  duration: "일정은 어느 정도로 생각하세요?",
};

function optionButtonClass(active: boolean) {
  return [
    "rounded-xl border px-4 py-3 text-sm font-medium transition",
    active
      ? "border-brand-600 bg-brand-600 text-white"
      : "border-brand-200 bg-white text-brand-800 hover:bg-brand-50",
  ].join(" ");
}

export default function AIPlannerForm({ userId }: { userId: string }) {
  const [step, setStep] = useState(0);
  const [region, setRegion] = useState<Region | null>(null);
  const [companion, setCompanion] = useState<Companion | null>(null);
  const [category, setCategory] = useState<Category | null>(null);
  const [stopCount, setStopCount] = useState<number | null>(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<PlanResult | null>(null);

  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const answered = { region, companion, category, duration: stopCount };
  const allAnswered = region && companion && category && stopCount;

  function goNext() {
    setStep((s) => Math.min(s + 1, QUESTIONS.length));
  }

  async function generate() {
    if (!region || !companion || !category || !stopCount) return;
    setLoading(true);
    setError(null);
    setResult(null);
    setSaved(false);

    const res = await fetch("/api/ai-planner", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ region, concept: companion, category, stopCount }),
    });
    setLoading(false);

    if (!res.ok) {
      const data = await res.json().catch(() => null);
      setError(data?.error ?? "코스 생성에 실패했어요.");
      return;
    }
    setResult(await res.json());
  }

  async function saveAsPlan() {
    if (!result || !region || !companion || !category) return;
    setSaving(true);
    setError(null);

    const supabase = createClient();
    const { data: plan, error: planError } = await supabase
      .from("plans")
      .insert({
        user_id: userId,
        title: result.title,
        description: result.description,
        region,
        category,
        concept: COMPANION_TO_CONCEPT[companion],
        is_public: false,
      })
      .select()
      .single();

    if (planError || !plan) {
      setSaving(false);
      setError(planError?.message ?? "계획 저장에 실패했어요.");
      return;
    }

    const { error: itemsError } = await supabase.from("plan_items").insert(
      result.spots.map((spot, position) => ({
        plan_id: plan.id,
        user_id: userId,
        spot_id: spot.id,
        position,
      }))
    );

    setSaving(false);
    if (itemsError) {
      setError(itemsError.message);
      return;
    }
    setSaved(true);
  }

  const isReview = step >= QUESTIONS.length;

  return (
    <div>
      <h1 className="mb-2 font-heading text-2xl text-brand-800 md:text-3xl">AI 여행 코스 생성기</h1>
      <p className="mb-6 text-brand-900/60">
        몇 가지만 알려주시면 실제 등록된 장소들로 나만의 여행 코스를 바로 만들어드려요.
      </p>

      {!result && (
        <div className="rounded-2xl border border-brand-100 bg-white p-5">
          {!isReview ? (
            <>
              <div className="mb-4 flex items-center justify-between">
                <p className="text-xs font-medium text-brand-500">
                  {step + 1}/{QUESTIONS.length}
                </p>
                {step > 0 && (
                  <button
                    onClick={() => setStep((s) => Math.max(s - 1, 0))}
                    className="text-xs text-brand-900/40 hover:text-brand-700"
                  >
                    이전
                  </button>
                )}
              </div>
              <h2 className="mb-4 font-heading text-lg text-brand-800">
                {QUESTION_LABEL[QUESTIONS[step]]}
              </h2>

              {QUESTIONS[step] === "region" && (
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                  {REGIONS.map((r) => (
                    <button
                      key={r}
                      onClick={() => {
                        setRegion(r);
                        goNext();
                      }}
                      className={optionButtonClass(region === r)}
                    >
                      {r}
                    </button>
                  ))}
                </div>
              )}

              {QUESTIONS[step] === "companion" && (
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {COMPANIONS.map((c) => (
                    <button
                      key={c}
                      onClick={() => {
                        setCompanion(c);
                        goNext();
                      }}
                      className={optionButtonClass(companion === c)}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              )}

              {QUESTIONS[step] === "category" && (
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {CATEGORIES.map((c) => (
                    <button
                      key={c}
                      onClick={() => {
                        setCategory(c);
                        goNext();
                      }}
                      className={optionButtonClass(category === c)}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              )}

              {QUESTIONS[step] === "duration" && (
                <div className="grid grid-cols-2 gap-2">
                  {DURATIONS.map((d) => (
                    <button
                      key={d.label}
                      onClick={() => {
                        setStopCount(d.stopCount);
                        goNext();
                      }}
                      className={optionButtonClass(stopCount === d.stopCount)}
                    >
                      {d.label}
                    </button>
                  ))}
                </div>
              )}
            </>
          ) : (
            <>
              <h2 className="mb-4 font-heading text-lg text-brand-800">이렇게 만들어드릴게요</h2>
              <ul className="mb-5 space-y-1.5 text-sm text-brand-900/70">
                <li>희망 지역: {region}</li>
                <li>동행: {companion}</li>
                <li>선호 스타일: {category}</li>
                <li>
                  일정: {DURATIONS.find((d) => d.stopCount === stopCount)?.label} ({stopCount}곳)
                </li>
              </ul>
              <div className="flex gap-2">
                <button
                  onClick={() => setStep(0)}
                  className="rounded-xl border border-brand-200 px-4 py-3 text-sm font-medium text-brand-700 transition hover:bg-brand-50"
                >
                  다시 답하기
                </button>
                <button
                  onClick={generate}
                  disabled={loading || !allAnswered}
                  className="flex-1 rounded-xl bg-brand-600 py-3 text-sm font-medium text-white transition hover:bg-brand-700 disabled:opacity-50"
                >
                  {loading ? "코스를 만드는 중..." : "코스 만들기"}
                </button>
              </div>
            </>
          )}

          {error && <p className="mt-3 text-sm text-red-500">{error}</p>}
        </div>
      )}

      {result && (
        <div className="rounded-2xl border border-brand-100 bg-white p-5">
          <h2 className="font-heading text-xl text-brand-800">{result.title}</h2>
          <p className="mt-1 text-sm text-brand-900/60">{result.description}</p>

          <div className="mt-4 flex flex-col gap-3">
            {result.spots.map((spot, idx) => (
              <div key={spot.id} className="flex items-center gap-3 rounded-xl bg-brand-50 p-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-600 text-xs font-bold text-white">
                  {idx + 1}
                </span>
                <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-gray-100">
                  <Image src={spot.image} alt={spot.name} fill className="object-cover" />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-gray-900">{spot.name}</p>
                  <p className="truncate text-xs text-brand-900/40">
                    {spot.region} · {spot.type}
                  </p>
                </div>
              </div>
            ))}
          </div>

          {saved ? (
            <p className="mt-4 text-sm text-green-600">계획에 저장했어요. 마이페이지에서 확인해보세요.</p>
          ) : (
            <div className="mt-4 flex gap-2">
              <button
                onClick={() => setResult(null)}
                className="rounded-xl border border-brand-200 px-4 py-3 text-sm font-medium text-brand-700 transition hover:bg-brand-50"
              >
                다시 만들기
              </button>
              <button
                onClick={saveAsPlan}
                disabled={saving}
                className="flex-1 rounded-xl bg-brand-600 py-3 text-sm font-medium text-white transition hover:bg-brand-700 disabled:opacity-50"
              >
                {saving ? "저장 중..." : "이 코스로 계획 저장하기"}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
