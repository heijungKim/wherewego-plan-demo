"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { PROVINCE_DISTRICTS, PROVINCE_NAMES, SPOT_CATEGORIES } from "@/lib/filters";
import type { SpotRequest, SpotRequestStatus } from "@/lib/spotRequests";

const inputClass =
  "w-full rounded-xl border border-brand-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500";

const STATUS_LABEL: Record<SpotRequestStatus, string> = {
  pending: "검토 중",
  approved: "반영 완료",
  rejected: "반영 안 함",
};

const STATUS_CLASS: Record<SpotRequestStatus, string> = {
  pending: "bg-brand-50 text-brand-700",
  approved: "bg-green-50 text-green-700",
  rejected: "bg-gray-100 text-gray-500",
};

export default function SpotRequestForm({
  currentUserId,
  initialRequests,
}: {
  currentUserId: string | null;
  initialRequests: SpotRequest[];
}) {
  const [requests, setRequests] = useState(initialRequests);
  const [name, setName] = useState("");
  const [province, setProvince] = useState<string>(PROVINCE_NAMES[0]);
  const [district, setDistrict] = useState<string>(PROVINCE_DISTRICTS[PROVINCE_NAMES[0]][0]);
  const [category, setCategory] = useState<string>(SPOT_CATEGORIES[0]);
  const [address, setAddress] = useState("");
  const [reason, setReason] = useState("");
  const [highlightInput, setHighlightInput] = useState("");
  const [highlights, setHighlights] = useState<string[]>([]);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [analyzingImage, setAnalyzingImage] = useState(false);
  const [aiFilled, setAiFilled] = useState(false);
  const [placeFound, setPlaceFound] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function selectProvince(next: string) {
    setProvince(next);
    setDistrict(PROVINCE_DISTRICTS[next][0]);
  }

  function addHighlight() {
    const trimmed = highlightInput.trim();
    if (!trimmed) return;
    setHighlights((prev) => [...prev, trimmed]);
    setHighlightInput("");
  }

  function removeHighlight(index: number) {
    setHighlights((prev) => prev.filter((_, i) => i !== index));
  }

  async function handleImageChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !currentUserId) return;

    setError(null);
    setUploadingImage(true);
    const supabase = createClient();
    // Supabase Storage keys only allow S3-safe characters — the raw file
    // name (spaces, Korean text, etc. from something like a screenshot) gets
    // rejected as "Invalid key", so build the path from a safe extension only.
    const extMatch = file.name.match(/\.([a-zA-Z0-9]+)$/);
    const ext = extMatch ? extMatch[1].toLowerCase() : "jpg";
    const path = `${currentUserId}/${Date.now()}.${ext}`;
    const { error: uploadError } = await supabase.storage
      .from("spot-request-photos")
      .upload(path, file);

    setUploadingImage(false);
    if (uploadError) {
      setError(uploadError.message);
      return;
    }
    const { data } = supabase.storage.from("spot-request-photos").getPublicUrl(path);
    setImageUrl(data.publicUrl);
    analyzePhoto(data.publicUrl);
  }

  async function analyzePhoto(url: string) {
    setAnalyzingImage(true);
    setAiFilled(false);
    setPlaceFound(false);
    try {
      const res = await fetch("/api/analyze-photo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imageUrl: url }),
      });
      if (!res.ok) return;

      const result = await res.json();
      if (typeof result.category === "string" && (SPOT_CATEGORIES as readonly string[]).includes(result.category)) {
        setCategory(result.category);
      }
      if (typeof result.description === "string") {
        setReason((prev) => (prev.trim() ? prev : result.description));
      }
      if (Array.isArray(result.highlights)) {
        setHighlights((prev) => {
          const additions = result.highlights.filter(
            (h: unknown): h is string => typeof h === "string" && !prev.includes(h)
          );
          return [...prev, ...additions];
        });
      }

      // Only present when the photo had GPS EXIF and a nearby real place was
      // found via Kakao/Google/Naver local search — otherwise these are null
      // and the fields above (Claude-vision-only) are all we can offer.
      if (typeof result.name === "string" && result.name) {
        setName((prev) => (prev.trim() ? prev : result.name));
        setPlaceFound(true);
      }
      if (typeof result.address === "string" && result.address) {
        setAddress((prev) => (prev.trim() ? prev : result.address));
      }
      if (
        typeof result.province === "string" &&
        result.province &&
        PROVINCE_DISTRICTS[result.province]
      ) {
        setProvince(result.province);
        if (
          typeof result.district === "string" &&
          PROVINCE_DISTRICTS[result.province].includes(result.district)
        ) {
          setDistrict(result.district);
        }
      }

      setAiFilled(true);
    } catch {
      // Best-effort — the user can still fill the form manually.
    } finally {
      setAnalyzingImage(false);
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!currentUserId) {
      setError("로그인이 필요해요.");
      return;
    }
    if (!name.trim()) {
      setError("장소 이름을 입력해주세요.");
      return;
    }

    setSaving(true);
    const supabase = createClient();
    const { data, error: insertError } = await supabase
      .from("spot_requests")
      .insert({
        user_id: currentUserId,
        name: name.trim(),
        region: province,
        district,
        type: category,
        address: address.trim() || null,
        reason: reason.trim() || null,
        image_url: imageUrl,
        highlights,
      })
      .select(
        "id, user_id, name, region, district, type, address, reason, image_url, highlights, status, created_at"
      )
      .single();

    setSaving(false);
    if (insertError || !data) {
      setError(insertError?.message ?? "요청 등록에 실패했어요.");
      return;
    }

    const saved: SpotRequest = {
      id: data.id,
      userId: data.user_id,
      name: data.name,
      region: data.region,
      district: data.district,
      type: data.type,
      address: data.address,
      reason: data.reason,
      imageUrl: data.image_url,
      highlights: data.highlights ?? [],
      status: data.status,
      createdAt: data.created_at,
    };

    setRequests((prev) => [saved, ...prev]);
    setName("");
    setAddress("");
    setReason("");
    setHighlights([]);
    setImageUrl(null);
    setAiFilled(false);
    setPlaceFound(false);
  }

  return (
    <div>
      <h1 className="mb-2 font-heading text-2xl text-brand-800 md:text-3xl">여행지 추가 요청</h1>
      <p className="mb-6 text-brand-900/60">
        가고 싶은 곳이 아직 없다면 알려주세요. 관리자가 확인하고 반영할게요.
      </p>

      {currentUserId ? (
        <form onSubmit={submit} className="mb-8 flex flex-col gap-3 rounded-2xl border border-brand-100 bg-white p-5">
          <div>
            <p className="mb-1.5 text-xs font-medium text-brand-900/50">
              사진 (선택 — 올리면 AI가 아래 항목을 자동으로 채워봐요)
            </p>
            <input
              type="file"
              accept="image/*"
              onChange={handleImageChange}
              disabled={uploadingImage}
              className="text-sm text-brand-900/60 file:mr-3 file:rounded-lg file:border-0 file:bg-brand-100 file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-brand-700"
            />
            {uploadingImage && <p className="mt-1 text-xs text-brand-900/40">업로드 중...</p>}
            {analyzingImage && (
              <p className="mt-1 text-xs text-brand-900/40">AI가 사진을 분석하고 주변 실제 장소를 찾는 중...</p>
            )}
            {aiFilled && !analyzingImage && (
              <p className="mt-1 text-xs text-brand-600">
                {placeFound
                  ? "사진 속 위치 근처의 실제 장소를 찾아 이름·주소까지 채워봤어요. 확인하고 수정해주세요."
                  : "AI가 유형·설명·추천 항목을 채워봤어요. 사진에 위치 정보가 없어서 장소 이름은 직접 입력해주세요."}
              </p>
            )}
            {imageUrl && (
              <div className="relative mt-2 aspect-video w-full max-w-xs overflow-hidden rounded-xl bg-gray-100">
                <Image src={imageUrl} alt="첨부 사진" fill className="object-cover" />
              </div>
            )}
          </div>

          <input
            type="text"
            placeholder="장소 이름 (예: 성산일출봉)"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className={inputClass}
          />

          <div className="grid grid-cols-3 gap-3">
            <select value={province} onChange={(e) => selectProvince(e.target.value)} className={inputClass}>
              {PROVINCE_NAMES.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
            <select value={district} onChange={(e) => setDistrict(e.target.value)} className={inputClass}>
              {PROVINCE_DISTRICTS[province].map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
            <select value={category} onChange={(e) => setCategory(e.target.value)} className={inputClass}>
              {SPOT_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <input
            type="text"
            placeholder="주소 (선택, 정확할수록 찾기 쉬워요)"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            className={inputClass}
          />

          <textarea
            placeholder="추가하고 싶은 이유 (선택)"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            rows={2}
            className={`${inputClass} resize-none`}
          />

          <div>
            <p className="mb-1.5 text-xs font-medium text-brand-900/50">
              추천 항목 (이 장소에서 해볼 만한 것)
            </p>
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="예: 우도 땅콩 아이스크림 먹기"
                value={highlightInput}
                onChange={(e) => setHighlightInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addHighlight();
                  }
                }}
                className={inputClass}
              />
              <button
                type="button"
                onClick={addHighlight}
                className="shrink-0 rounded-xl border border-brand-200 px-4 text-sm font-medium text-brand-700 transition hover:bg-brand-50"
              >
                추가
              </button>
            </div>
            {highlights.length > 0 && (
              <ul className="mt-2 flex flex-col gap-1.5">
                {highlights.map((h, i) => (
                  <li
                    key={i}
                    className="flex items-center justify-between gap-2 rounded-lg bg-brand-50 px-3 py-1.5 text-sm text-brand-800"
                  >
                    <span className="truncate">{h}</span>
                    <button
                      type="button"
                      onClick={() => removeHighlight(i)}
                      aria-label="추천 항목 삭제"
                      className="shrink-0 text-brand-500 hover:text-brand-700"
                    >
                      <X size={14} />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {error && <p className="text-sm text-red-500">{error}</p>}

          <button
            type="submit"
            disabled={saving || uploadingImage || analyzingImage}
            className="rounded-xl bg-brand-600 py-2.5 text-sm font-medium text-white transition hover:bg-brand-700 disabled:opacity-50"
          >
            {saving ? "등록 중..." : "요청 보내기"}
          </button>
        </form>
      ) : (
        <p className="mb-8 rounded-2xl border border-brand-100 bg-white p-5 text-sm text-brand-900/60">
          <Link href="/login" className="font-medium text-brand-600 hover:underline">
            로그인
          </Link>
          하면 여행지 추가를 요청할 수 있어요.
        </p>
      )}

      {currentUserId && (
        <>
          <h2 className="mb-3 font-heading text-lg text-brand-800">내가 보낸 요청 ({requests.length})</h2>
          <div className="flex flex-col gap-3">
            {requests.map((req) => (
              <div
                key={req.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-brand-100 bg-white px-4 py-3"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-gray-900">
                    {req.name}
                    <span className="ml-2 text-xs font-normal text-brand-900/40">
                      {req.region}
                      {req.district ? ` ${req.district}` : ""} · {req.type}
                    </span>
                  </p>
                  {req.reason && <p className="mt-0.5 truncate text-xs text-gray-400">{req.reason}</p>}
                </div>
                <span
                  className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium ${STATUS_CLASS[req.status]}`}
                >
                  {STATUS_LABEL[req.status]}
                </span>
              </div>
            ))}
            {requests.length === 0 && (
              <p className="text-sm text-brand-900/40">아직 보낸 요청이 없어요.</p>
            )}
          </div>
        </>
      )}
    </div>
  );
}
