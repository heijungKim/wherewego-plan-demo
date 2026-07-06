"use client";

import { useState } from "react";
import type { ManagedSettingKey, SettingSource } from "@/lib/appSettings";

const SETTING_META: Record<ManagedSettingKey, { label: string; hint: string }> = {
  ANTHROPIC_API_KEY: {
    label: "Anthropic API 키",
    hint: "여행지 추가요청 사진 AI 분석에 사용 — console.anthropic.com/settings/keys",
  },
  KAKAO_REST_API_KEY: {
    label: "카카오 REST API 키",
    hint: "계획짜기 자동차 이동시간 · 사진 위치 기반 장소 검색(1순위) — Kakao Developers > 앱 키 > REST API 키",
  },
  ODSAY_API_KEY: {
    label: "ODsay API 키",
    hint: "계획짜기 대중교통 이동시간 — lab.odsay.com, Server 키 발급 + 서버 IP 등록 필요",
  },
  GOOGLE_PLACES_API_KEY: {
    label: "Google Places API 키",
    hint: "사진 위치 기반 장소 검색(2순위) — console.cloud.google.com, Places API 활성화 + 결제 계정 필요",
  },
  NAVER_CLIENT_ID: {
    label: "네이버 Client ID",
    hint: "사진 위치 기반 장소 검색(3순위) — developers.naver.com/apps, \"검색\" API",
  },
  NAVER_CLIENT_SECRET: {
    label: "네이버 Client Secret",
    hint: "위 Client ID와 한 쌍으로 발급돼요",
  },
  TOSS_SECRET_KEY: {
    label: "토스페이먼츠 Secret 키",
    hint: "구독 결제 서버 호출에 사용 (절대 클라이언트에 노출 안 됨) — developers.tosspayments.com",
  },
  TOSS_CLIENT_KEY: {
    label: "토스페이먼츠 Client 키",
    hint: "구독 결제창(카드 등록)에 사용, 브라우저에 노출되는 공개 키 — developers.tosspayments.com",
  },
  CRON_SECRET: {
    label: "정기결제 실행 시크릿",
    hint: "매월 자동청구 API(/api/cron/charge-subscriptions)를 외부 스케줄러가 호출할 때 쓰는 비밀값 — 아무 임의의 긴 문자열로 직접 정하세요",
  },
  OPENWEATHER_API_KEY: {
    label: "OpenWeatherMap API 키",
    hint: "실시간 여행 모드의 날씨 반영 대안 추천에 사용 — openweathermap.org/api, 무료 플랜으로 충분",
  },
};

const SOURCE_LABEL: Record<SettingSource, string> = {
  db: "이 페이지에서 저장됨",
  env: ".env.local에서 가져옴",
  unset: "설정 안 됨",
};

const SOURCE_CLASS: Record<SettingSource, string> = {
  db: "bg-green-50 text-green-700",
  env: "bg-brand-50 text-brand-700",
  unset: "bg-gray-100 text-gray-500",
};

function maskValue(value: string): string {
  if (value.length <= 4) return "••••";
  return `••••${value.slice(-4)}`;
}

export default function AdminSettingsForm({
  initialSettings,
}: {
  initialSettings: Record<ManagedSettingKey, { value: string | null; source: SettingSource }>;
}) {
  const [settings, setSettings] = useState(initialSettings);
  const [inputs, setInputs] = useState<Record<string, string>>({});
  const [savingKey, setSavingKey] = useState<ManagedSettingKey | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function save(key: ManagedSettingKey) {
    const value = inputs[key]?.trim();
    if (!value) return;

    setError(null);
    setSavingKey(key);
    const res = await fetch("/api/admin/settings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ key, value }),
    });
    setSavingKey(null);

    if (!res.ok) {
      const data = await res.json().catch(() => null);
      setError(data?.error ?? "저장에 실패했어요.");
      return;
    }

    setSettings((prev) => ({ ...prev, [key]: { value, source: "db" } }));
    setInputs((prev) => ({ ...prev, [key]: "" }));
  }

  return (
    <div>
      <h1 className="mb-2 font-heading text-2xl text-brand-800 md:text-3xl">API 키 관리</h1>
      <p className="mb-6 text-brand-900/60">
        여기서 저장한 키는 .env.local보다 우선 적용돼요. 서버 재시작 없이 바로 반영됩니다.
      </p>

      {error && <p className="mb-4 text-sm text-red-500">{error}</p>}

      <div className="flex flex-col gap-4">
        {(Object.keys(SETTING_META) as ManagedSettingKey[]).map((key) => {
          const meta = SETTING_META[key];
          const current = settings[key];
          return (
            <div key={key} className="rounded-2xl border border-brand-100 bg-white p-5">
              <div className="mb-1 flex items-center justify-between gap-2">
                <p className="font-medium text-gray-900">{meta.label}</p>
                <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium ${SOURCE_CLASS[current.source]}`}>
                  {SOURCE_LABEL[current.source]}
                </span>
              </div>
              <p className="mb-3 text-xs text-brand-900/40">{meta.hint}</p>
              {current.value && (
                <p className="mb-2 font-mono text-xs text-brand-900/50">현재 값: {maskValue(current.value)}</p>
              )}
              <div className="flex gap-2">
                <input
                  type="password"
                  placeholder={current.value ? "새 값으로 교체" : "값을 입력하세요"}
                  value={inputs[key] ?? ""}
                  onChange={(e) => setInputs((prev) => ({ ...prev, [key]: e.target.value }))}
                  className="w-full rounded-xl border border-brand-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500"
                />
                <button
                  type="button"
                  onClick={() => save(key)}
                  disabled={savingKey === key || !inputs[key]?.trim()}
                  className="shrink-0 rounded-xl bg-brand-600 px-4 text-sm font-medium text-white transition hover:bg-brand-700 disabled:opacity-50"
                >
                  {savingKey === key ? "저장 중..." : "저장"}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
