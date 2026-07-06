"use client";

import { useEffect, useRef, useState } from "react";
import KakaoMap from "@/components/KakaoMap";
import { distanceKm } from "@/lib/geo";
import { questsFor } from "@/lib/quests";
import type { Plan, PlanStop } from "@/lib/plans";

interface Position {
  latitude: number;
  longitude: number;
}

interface DirectionsInfo {
  car: { distanceKm: number; durationMin: number } | null;
  transit: { distanceKm: number; durationMin: number } | null;
}

interface WeatherInfo {
  isRainy: boolean;
  tempC: number | null;
  description: string | null;
}

const ARRIVAL_THRESHOLD_KM = 0.1;
const MIN_ACCURACY_FOR_DISTANCE_M = 50;
const DIRECTIONS_REFETCH_KM = 0.05;

export default function LiveTripView({
  plan,
  initialQuestCompletions,
}: {
  plan: Plan;
  initialQuestCompletions: string[];
}) {
  const [spots, setSpots] = useState<PlanStop[]>(plan.spots);
  const [questCompletions, setQuestCompletions] = useState<Set<string>>(
    new Set(initialQuestCompletions)
  );
  const [livePosition, setLivePosition] = useState<Position | null>(null);
  const [geoError, setGeoError] = useState<string | null>(null);
  const [sessionDistanceKm, setSessionDistanceKm] = useState(0);
  const [directions, setDirections] = useState<DirectionsInfo | null>(null);
  const [weather, setWeather] = useState<WeatherInfo | null>(null);
  const [confirming, setConfirming] = useState(false);

  const lastDistanceReadingRef = useRef<Position | null>(null);
  const lastDirectionsFetchRef = useRef<Position | null>(null);
  const lastWeatherStopIdRef = useRef<string | null>(null);

  const nextStop = spots.find((s) => !s.visitedAt) ?? null;
  const visitedCount = spots.filter((s) => s.visitedAt).length;

  // GPS 위치 추적
  useEffect(() => {
    if (!("geolocation" in navigator)) {
      setGeoError("이 브라우저에서는 위치 확인을 지원하지 않아요.");
      return;
    }
    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        const next = { latitude: pos.coords.latitude, longitude: pos.coords.longitude };
        setGeoError(null);
        setLivePosition(next);

        if (pos.coords.accuracy <= MIN_ACCURACY_FOR_DISTANCE_M && lastDistanceReadingRef.current) {
          const delta = distanceKm(
            {
              latitude: lastDistanceReadingRef.current.latitude,
              longitude: lastDistanceReadingRef.current.longitude,
            },
            { latitude: next.latitude, longitude: next.longitude }
          );
          // GPS 튐 방지 — 한 번에 2km 넘게 이동한 걸로 나오면 오차로 간주하고 무시
          if (Number.isFinite(delta) && delta < 2) {
            setSessionDistanceKm((prev) => prev + delta);
          }
        }
        if (pos.coords.accuracy <= MIN_ACCURACY_FOR_DISTANCE_M) {
          lastDistanceReadingRef.current = next;
        }
      },
      (err) => {
        setGeoError(
          err.code === err.PERMISSION_DENIED
            ? "위치 권한을 허용하면 실시간 여행 모드를 사용할 수 있어요."
            : "위치 정보를 가져오지 못했어요."
        );
      },
      { enableHighAccuracy: true, maximumAge: 5000 }
    );
    return () => navigator.geolocation.clearWatch(watchId);
  }, []);

  // 다음 목적지까지 거리/이동시간 — 너무 잦은 호출을 피하려고 50m 이상 움직였을 때만 재조회
  useEffect(() => {
    if (!livePosition || !nextStop || nextStop.latitude === null || nextStop.longitude === null) return;

    const last = lastDirectionsFetchRef.current;
    if (last) {
      const moved = distanceKm(
        { latitude: last.latitude, longitude: last.longitude },
        { latitude: livePosition.latitude, longitude: livePosition.longitude }
      );
      if (moved < DIRECTIONS_REFETCH_KM) return;
    }
    lastDirectionsFetchRef.current = livePosition;

    fetch("/api/directions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        origin: { lat: livePosition.latitude, lng: livePosition.longitude },
        destination: { lat: nextStop.latitude, lng: nextStop.longitude },
      }),
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => data && setDirections(data))
      .catch(() => {});
  }, [livePosition, nextStop]);

  // 다음 목적지가 바뀔 때만 날씨 조회
  useEffect(() => {
    if (!nextStop || nextStop.latitude === null || nextStop.longitude === null) {
      setWeather(null);
      return;
    }
    if (lastWeatherStopIdRef.current === nextStop.id) return;
    lastWeatherStopIdRef.current = nextStop.id;

    fetch("/api/weather", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ lat: nextStop.latitude, lng: nextStop.longitude }),
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => data && setWeather(data))
      .catch(() => {});
  }, [nextStop]);

  const arrivalDistanceKm =
    livePosition && nextStop && nextStop.latitude !== null && nextStop.longitude !== null
      ? distanceKm(
          { latitude: livePosition.latitude, longitude: livePosition.longitude },
          { latitude: nextStop.latitude, longitude: nextStop.longitude }
        )
      : null;
  const canConfirmArrival = arrivalDistanceKm !== null && arrivalDistanceKm < ARRIVAL_THRESHOLD_KM;

  async function confirmArrival() {
    if (!nextStop || confirming) return;
    setConfirming(true);
    try {
      const res = await fetch(`/api/trips/${nextStop.planItemId}/visit`, { method: "POST" });
      if (!res.ok) return;
      const data = await res.json();
      setSpots((prev) =>
        prev.map((s) => (s.planItemId === nextStop.planItemId ? { ...s, visitedAt: data.visitedAt } : s))
      );
      setDirections(null);
    } finally {
      setConfirming(false);
    }
  }

  async function toggleQuest(stop: PlanStop, questKey: string, completed: boolean) {
    const mapKey = `${stop.planItemId}:${questKey}`;
    setQuestCompletions((prev) => {
      const next = new Set(prev);
      if (completed) next.add(mapKey);
      else next.delete(mapKey);
      return next;
    });
    const res = await fetch(`/api/trips/${stop.planItemId}/quests`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ questKey, completed }),
    });
    if (!res.ok) {
      // 실패하면 되돌리기
      setQuestCompletions((prev) => {
        const next = new Set(prev);
        if (completed) next.delete(mapKey);
        else next.add(mapKey);
        return next;
      });
    }
  }

  const rainAlternatives =
    weather?.isRainy && nextStop
      ? spots.filter((s) => s.type === "맛집" && !s.visitedAt && s.id !== nextStop.id).slice(0, 3)
      : [];

  return (
    <div>
      <div className="mb-6">
        <p className="text-sm font-medium text-brand-600">{plan.region}</p>
        <h1 className="mt-1 font-heading text-2xl text-brand-800 md:text-3xl">여행 진행 모드</h1>
        <p className="mt-1 text-sm text-brand-900/40">{plan.title}</p>
      </div>

      {geoError && (
        <div className="mb-4 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-700">{geoError}</div>
      )}

      <div className="mb-4 flex items-center gap-3">
        <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-brand-100">
          <div
            className="h-full rounded-full bg-brand-500 transition-all"
            style={{ width: `${spots.length ? (visitedCount / spots.length) * 100 : 0}%` }}
          />
        </div>
        <span className="whitespace-nowrap text-sm text-brand-900/60">
          {visitedCount}/{spots.length}곳 완료
        </span>
      </div>
      <p className="mb-6 text-xs text-brand-900/40">
        이 화면을 켠 이후 이동 거리: {sessionDistanceKm.toFixed(1)}km
      </p>

      <div className="mb-6">
        <KakaoMap spots={spots} livePosition={livePosition} />
      </div>

      {!nextStop ? (
        <div className="mb-8 rounded-2xl border border-brand-100 bg-white p-6 text-center">
          <p className="font-heading text-xl text-brand-800">코스 완주! 🎉</p>
          <p className="mt-1 text-sm text-brand-900/50">모든 목적지를 다녀오셨어요.</p>
        </div>
      ) : (
        <div className="mb-8 rounded-2xl border border-brand-100 bg-white p-6">
          <p className="text-xs font-medium text-brand-500">다음 목적지</p>
          <h2 className="mt-1 font-heading text-xl text-brand-800">{nextStop.name}</h2>

          {directions && (directions.car || directions.transit) && (
            <div className="mt-3 flex flex-wrap gap-4 text-sm text-brand-900/60">
              {directions.car && (
                <span>🚗 {directions.car.distanceKm.toFixed(1)}km · {Math.round(directions.car.durationMin)}분</span>
              )}
              {directions.transit && (
                <span>
                  🚌 {directions.transit.distanceKm.toFixed(1)}km · {Math.round(directions.transit.durationMin)}분
                </span>
              )}
            </div>
          )}

          <div className="mt-4 flex flex-wrap gap-3">
            {nextStop.latitude !== null && nextStop.longitude !== null && (
              <a
                href={`https://map.kakao.com/link/to/${encodeURIComponent(nextStop.name)},${nextStop.latitude},${nextStop.longitude}`}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-xl border border-brand-200 px-4 py-2 text-sm font-medium text-brand-700 transition hover:bg-brand-50"
              >
                카카오맵으로 길찾기
              </a>
            )}
            {canConfirmArrival && (
              <button
                onClick={confirmArrival}
                disabled={confirming}
                className="rounded-xl bg-brand-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-brand-700 disabled:opacity-50"
              >
                {confirming ? "확인 중..." : "도착했어요 · 도착 확인"}
              </button>
            )}
          </div>

          {weather?.isRainy && (
            <div className="mt-4 rounded-xl bg-sky-50 p-4 text-sm text-sky-800">
              <p>
                🌧 {nextStop.name} 근처에 {weather.description ?? "비/눈"} 예보가 있어요
                {weather.tempC !== null ? ` (${weather.tempC}°C)` : ""}.
              </p>
              {rainAlternatives.length > 0 && (
                <p className="mt-1">
                  같은 코스 안의 실내 대안: {rainAlternatives.map((s) => s.name).join(", ")}
                </p>
              )}
            </div>
          )}

          <div className="mt-5">
            <p className="mb-2 text-xs font-medium text-brand-500">퀘스트</p>
            <ul className="space-y-2">
              {questsFor(nextStop.type).map((q) => {
                const key = `${nextStop.planItemId}:${q.key}`;
                const checked = questCompletions.has(key);
                return (
                  <li key={q.key} className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={(e) => toggleQuest(nextStop, q.key, e.target.checked)}
                      className="h-4 w-4 rounded border-brand-300 text-brand-600"
                    />
                    <span className={checked ? "text-brand-900/40 line-through" : "text-brand-900/80"}>
                      {q.label}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      )}

      <div>
        <p className="mb-3 text-sm font-medium text-brand-800">전체 코스</p>
        <ul className="space-y-2">
          {spots.map((s, idx) => (
            <li
              key={s.planItemId}
              className={`flex items-center gap-3 rounded-xl border px-4 py-3 text-sm ${
                s.visitedAt ? "border-brand-100 bg-brand-50/50 text-brand-900/40" : "border-brand-100 bg-white"
              }`}
            >
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-100 text-xs font-semibold text-brand-700">
                {s.visitedAt ? "✓" : idx + 1}
              </span>
              <span className={s.visitedAt ? "line-through" : ""}>{s.name}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
