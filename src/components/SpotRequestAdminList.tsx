"use client";

import { useState } from "react";
import Image from "next/image";
import { formatRelativeTime } from "@/lib/format";
import type { SpotRequest, SpotRequestStatus } from "@/lib/spotRequests";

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

export default function SpotRequestAdminList({ initialRequests }: { initialRequests: SpotRequest[] }) {
  const [requests, setRequests] = useState(initialRequests);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function updateStatus(id: string, status: "approved" | "rejected") {
    setError(null);
    setUpdatingId(id);
    const res = await fetch("/api/admin/spot-requests", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    setUpdatingId(null);

    if (!res.ok) {
      const data = await res.json().catch(() => null);
      setError(data?.error ?? "처리에 실패했어요.");
      return;
    }
    setRequests((prev) => prev.map((r) => (r.id === id ? { ...r, status } : r)));
  }

  return (
    <div>
      <h1 className="mb-2 font-heading text-2xl text-brand-800 md:text-3xl">여행지 추가 요청 관리</h1>
      <p className="mb-6 text-brand-900/60">사용자들이 보낸 요청 {requests.length}건</p>

      {error && <p className="mb-4 text-sm text-red-500">{error}</p>}

      <div className="flex flex-col gap-3">
        {requests.map((req) => (
          <div key={req.id} className="rounded-2xl border border-brand-100 bg-white p-5">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="min-w-0 flex-1">
                <p className="font-medium text-gray-900">
                  {req.name}{" "}
                  <span className="text-sm font-normal text-brand-900/40">
                    {req.region}
                    {req.district ? ` ${req.district}` : ""} · {req.type}
                  </span>
                </p>
                {req.address && <p className="mt-1 text-sm text-gray-500">{req.address}</p>}
                {req.reason && <p className="mt-1 text-sm text-gray-600">{req.reason}</p>}
                {req.highlights.length > 0 && (
                  <ul className="mt-2 flex flex-wrap gap-1.5">
                    {req.highlights.map((h, i) => (
                      <li
                        key={i}
                        className="rounded-full bg-brand-50 px-2.5 py-1 text-xs font-medium text-brand-700"
                      >
                        {h}
                      </li>
                    ))}
                  </ul>
                )}
                {req.imageUrl && (
                  <div className="relative mt-3 aspect-video w-full max-w-xs overflow-hidden rounded-xl bg-gray-100">
                    <Image src={req.imageUrl} alt={`${req.name} 참고 사진`} fill className="object-cover" />
                  </div>
                )}
                <p className="mt-2 text-xs text-brand-900/40">{formatRelativeTime(req.createdAt)}</p>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <span className={`rounded-full px-3 py-1 text-xs font-medium ${STATUS_CLASS[req.status]}`}>
                  {STATUS_LABEL[req.status]}
                </span>
                {req.status === "pending" && (
                  <>
                    <button
                      onClick={() => updateStatus(req.id, "approved")}
                      disabled={updatingId === req.id}
                      className="rounded-lg bg-brand-600 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-brand-700 disabled:opacity-50"
                    >
                      반영 완료
                    </button>
                    <button
                      onClick={() => updateStatus(req.id, "rejected")}
                      disabled={updatingId === req.id}
                      className="rounded-lg border border-brand-200 px-3 py-1.5 text-xs font-medium text-brand-700 transition hover:bg-brand-50 disabled:opacity-50"
                    >
                      반영 안 함
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        ))}
        {requests.length === 0 && <p className="text-sm text-brand-900/40">아직 들어온 요청이 없어요.</p>}
      </div>
    </div>
  );
}
