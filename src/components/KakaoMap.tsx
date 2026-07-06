"use client";

import { useEffect, useRef, useState } from "react";
import type { Spot } from "@/types";

declare global {
  interface Window {
    kakao: any;
  }
}

interface LivePosition {
  latitude: number;
  longitude: number;
}

export default function KakaoMap({
  spots,
  livePosition,
}: {
  spots: Spot[];
  livePosition?: LivePosition | null;
}) {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<any>(null);
  const liveMarkerRef = useRef<any>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "no-key" | "no-location" | "error">(
    "loading"
  );

  const validSpots = spots.filter(
    (s): s is Spot & { latitude: number; longitude: number } =>
      s.latitude !== null && s.longitude !== null
  );
  // Stable key so the effect below only re-runs when the actual set of
  // spots/coordinates changes, not on every re-render that happens to pass
  // a new array literal (e.g. a parent re-rendering for unrelated state).
  const spotsKey = validSpots.map((s) => `${s.id}:${s.latitude}:${s.longitude}`).join("|");

  useEffect(() => {
    const appKey = process.env.NEXT_PUBLIC_KAKAO_MAP_KEY;
    if (!appKey) {
      setStatus("no-key");
      return;
    }
    if (validSpots.length === 0) {
      setStatus("no-location");
      return;
    }

    function render() {
      const { kakao } = window;
      if (!mapRef.current) return;

      const center = new kakao.maps.LatLng(validSpots[0].latitude, validSpots[0].longitude);
      const map = new kakao.maps.Map(mapRef.current, { center, level: 6 });
      const bounds = new kakao.maps.LatLngBounds();
      const path: any[] = [];

      validSpots.forEach((spot, idx) => {
        const position = new kakao.maps.LatLng(spot.latitude, spot.longitude);
        bounds.extend(position);
        path.push(position);

        const marker = new kakao.maps.Marker({ position, map });
        const badge = new kakao.maps.CustomOverlay({
          position,
          yAnchor: 2.6,
          content: `<div style="background:#bd5f32;color:#fff;font-size:12px;font-weight:700;line-height:1;padding:3px 7px;border-radius:9999px;box-shadow:0 1px 3px rgba(0,0,0,.3);">${idx + 1}</div>`,
        });
        badge.setMap(map);

        const infoWindow = new kakao.maps.InfoWindow({
          content: `<div style="padding:6px 10px;font-size:12px;white-space:nowrap;">${spot.name}</div>`,
        });
        kakao.maps.event.addListener(marker, "click", () => infoWindow.open(map, marker));
      });

      if (path.length > 1) {
        new kakao.maps.Polyline({
          map,
          path,
          strokeWeight: 3,
          strokeColor: "#bd5f32",
          strokeOpacity: 0.85,
          strokeStyle: "solid",
        });
      }

      map.setBounds(bounds);
      mapInstanceRef.current = map;
      setStatus("ready");
    }

    if (window.kakao?.maps?.LatLng) {
      window.kakao.maps.load(render);
      return;
    }

    const existing = document.getElementById("kakao-map-sdk") as HTMLScriptElement | null;
    if (existing) {
      existing.addEventListener("load", () => window.kakao.maps.load(render));
      existing.addEventListener("error", () => setStatus("error"));
      return;
    }

    const script = document.createElement("script");
    script.id = "kakao-map-sdk";
    script.src = `https://dapi.kakao.com/v2/maps/sdk.js?appkey=${appKey}&autoload=false`;
    script.async = true;
    script.onload = () => window.kakao.maps.load(render);
    script.onerror = () => setStatus("error");
    document.head.appendChild(script);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spotsKey]);

  useEffect(() => {
    const map = mapInstanceRef.current;
    if (status !== "ready" || !map || !window.kakao?.maps) return;

    if (!livePosition) {
      liveMarkerRef.current?.setMap(null);
      liveMarkerRef.current = null;
      return;
    }

    const { kakao } = window;
    const position = new kakao.maps.LatLng(livePosition.latitude, livePosition.longitude);

    if (!liveMarkerRef.current) {
      liveMarkerRef.current = new kakao.maps.CustomOverlay({
        position,
        zIndex: 10,
        content:
          '<div style="width:14px;height:14px;border-radius:9999px;background:#2563eb;' +
          'box-shadow:0 0 0 4px rgba(37,99,235,.3);"></div>',
      });
      liveMarkerRef.current.setMap(map);
    } else {
      liveMarkerRef.current.setPosition(position);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, livePosition?.latitude, livePosition?.longitude]);

  if (status === "no-key") {
    return (
      <div className="flex h-72 items-center justify-center rounded-2xl bg-brand-50 text-sm text-brand-900/50 sm:h-96">
        지도 연동은 준비 중이에요.
      </div>
    );
  }
  if (status === "no-location") {
    return (
      <div className="flex h-72 items-center justify-center rounded-2xl bg-brand-50 text-sm text-brand-900/50 sm:h-96">
        지도에 표시할 위치 정보가 없어요.
      </div>
    );
  }
  if (status === "error") {
    return (
      <div className="flex h-72 items-center justify-center rounded-2xl bg-brand-50 text-sm text-brand-900/50 sm:h-96">
        지도를 불러오지 못했어요. 카카오 앱 키/도메인 설정을 확인해주세요.
      </div>
    );
  }

  return <div ref={mapRef} className="h-72 w-full overflow-hidden rounded-2xl sm:h-96" />;
}
