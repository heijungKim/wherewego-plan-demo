"use client";

import { useState } from "react";

// Manual test harness for the ODsay transit key behind /api/directions.
// Kakao Mobility (car) is already confirmed working, so this only exercises
// ODsay — paste a candidate key and see the raw HTTP response, which shows
// exactly what ODsay said instead of the null-on-failure the real feature
// falls back to.

const inputClass =
  "w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-brand-500";

// 강남역 → 서울시청, a route ODsay definitely has transit coverage for.
const SAMPLE_ORIGIN = { lat: 37.497952, lng: 127.027619 };
const SAMPLE_DEST = { lat: 37.566295, lng: 126.978388 };

export default function DirectionsTestPage() {
  const [odsayKey, setOdsayKey] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);

  async function runTest() {
    setLoading(true);
    setResult(null);
    try {
      const res = await fetch("/api/dev/test-directions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          origin: SAMPLE_ORIGIN,
          destination: SAMPLE_DEST,
          testKakao: false,
          odsayKey: odsayKey.trim() || undefined,
        }),
      });
      setResult(await res.json());
    } catch (err) {
      setResult({ error: String(err) });
    } finally {
      setLoading(false);
    }
  }

  const odsay = result?.odsay;
  const succeeded =
    odsay?.ok &&
    (() => {
      try {
        return !JSON.parse(odsay.body || "{}")?.error;
      } catch {
        return false;
      }
    })();

  return (
    <div className="mx-auto max-w-2xl p-6">
      <h1 className="mb-1 text-xl font-semibold">ODsay 키 테스트</h1>
      <p className="mb-6 text-sm text-gray-500">
        키를 넣고 테스트를 누르면 강남역 → 서울시청 경로로 바로 확인합니다. 비워두면 서버
        .env.local의 ODSAY_API_KEY로 테스트해요.
      </p>

      <label className="block text-sm">
        ODsay API 키
        <input
          className={inputClass}
          placeholder="비우면 서버 ODSAY_API_KEY 사용"
          value={odsayKey}
          onChange={(e) => setOdsayKey(e.target.value)}
        />
      </label>

      <button
        onClick={runTest}
        disabled={loading}
        className="mt-4 rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
      >
        {loading ? "테스트 중..." : "테스트"}
      </button>

      {result && (
        <>
          <p className={`mt-5 text-sm font-medium ${succeeded ? "text-green-600" : "text-red-600"}`}>
            {succeeded ? "인증 성공 — 대중교통 시간을 가져올 수 있어요." : "아직 실패하고 있어요."}
          </p>
          <pre className="mt-3 overflow-x-auto rounded-lg bg-gray-900 p-4 text-xs text-gray-100">
            {JSON.stringify(odsay, null, 2)}
          </pre>
        </>
      )}
    </div>
  );
}
