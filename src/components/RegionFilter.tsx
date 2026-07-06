"use client";

import { useState } from "react";
import clsx from "clsx";
import { ChevronLeft } from "lucide-react";
import { PROVINCE_DISTRICTS, PROVINCE_NAMES } from "@/lib/filters";

const chipClass = (active: boolean) =>
  clsx(
    "rounded-full border px-3 py-1 text-sm font-medium transition",
    active
      ? "border-brand-600 bg-brand-50 text-brand-700"
      : "border-brand-200 text-brand-900/50 hover:border-brand-400"
  );

export interface LocationFilter {
  province: string | null;
  district: string | null;
}

// Emits { province, district } so the consumer can match it against a spot's
// real street address (which always starts with the full official province
// name, e.g. "서울특별시 성북구 ..."), rather than our coarse per-city Region
// tag — that's what lets a specific 구/군 actually surface real matches.
export default function RegionFilter({ onChange }: { onChange: (location: LocationFilter) => void }) {
  const [province, setProvince] = useState<string | null>(null);
  const [district, setDistrict] = useState<string | null>(null);

  function reset() {
    setProvince(null);
    setDistrict(null);
    onChange({ province: null, district: null });
  }

  function selectProvince(name: string) {
    setProvince(name);
    setDistrict(null);
    onChange({ province: name, district: null });
  }

  function selectDistrictAll() {
    setDistrict(null);
    onChange({ province, district: null });
  }

  function selectDistrict(name: string) {
    setDistrict(name);
    onChange({ province, district: name });
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-2">
        <span className="w-14 shrink-0 text-sm font-medium text-brand-900/50">지역</span>
        {province === null ? (
          <>
            <button onClick={reset} className={chipClass(true)}>
              전체
            </button>
            {PROVINCE_NAMES.map((name) => (
              <button key={name} onClick={() => selectProvince(name)} className={chipClass(false)}>
                {name}
              </button>
            ))}
          </>
        ) : (
          <button
            onClick={reset}
            className="flex items-center gap-1 rounded-full border border-brand-600 bg-brand-600 px-3 py-1 text-sm font-medium text-white transition hover:bg-brand-700"
          >
            <ChevronLeft size={14} />
            {province}
          </button>
        )}
      </div>

      {province && PROVINCE_DISTRICTS[province].length > 1 && (
        <div className="flex flex-wrap items-center gap-2 pl-16">
          <button onClick={selectDistrictAll} className={chipClass(district === null)}>
            전체
          </button>
          {PROVINCE_DISTRICTS[province].map((name) => (
            <button key={name} onClick={() => selectDistrict(name)} className={chipClass(district === name)}>
              {name}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
