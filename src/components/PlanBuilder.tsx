"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { Bus, Car, Plus, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { CATEGORIES, CONCEPTS, PROVINCE_DISTRICTS, PROVINCE_NAMES, REGIONS } from "@/lib/filters";
import { distanceKm } from "@/lib/geo";
import type { Category, Concept, Region, Spot, SpotType } from "@/types";
import RegionFilter, { type LocationFilter } from "./RegionFilter";
import SpotDetailModal from "./SpotDetailModal";

const SPOT_TYPES: SpotType[] = ["명소", "맛집", "놀거리"];

interface DirectionsLeg {
  distanceKm: number;
  durationMin: number;
}

type DirectionsEntry =
  | { status: "loading" }
  | { status: "error" }
  | { status: "done"; car: DirectionsLeg | null; transit: DirectionsLeg | null };

function formatMinutes(min: number): string {
  const rounded = Math.round(min);
  if (rounded < 60) return `${rounded}분`;
  return `${Math.floor(rounded / 60)}시간 ${rounded % 60}분`;
}

// Between-stop connector for the draft route: shows straight-line distance
// immediately, then fills in real car/transit travel time once /api/directions
// resolves (entry is undefined while that fetch hasn't been kicked off yet).
function RouteLeg({ from, to, entry }: { from: Spot; to: Spot; entry: DirectionsEntry | undefined }) {
  const straight = distanceKm(from, to);

  return (
    <div className="ml-2.5 flex flex-col gap-1 border-l-2 border-dashed border-brand-200 py-2 pl-3 text-xs text-brand-900/50">
      <span>{Number.isFinite(straight) ? `직선거리 약 ${straight.toFixed(1)}km` : "좌표 정보가 없어요"}</span>
      {(!entry || entry.status === "loading") && (
        <span className="text-brand-900/30">이동 시간 조회 중...</span>
      )}
      {entry?.status === "error" && <span className="text-brand-900/30">이동 시간 정보를 가져오지 못했어요</span>}
      {entry?.status === "done" && (
        <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="flex items-center gap-1">
            <Car size={13} />
            {entry.car ? formatMinutes(entry.car.durationMin) : "정보 없음"}
          </span>
          <span className="flex items-center gap-1">
            <Bus size={13} />
            {entry.transit ? formatMinutes(entry.transit.durationMin) : "정보 없음"}
          </span>
        </span>
      )}
    </div>
  );
}

function SpotCard({
  spot,
  added,
  onSelect,
  onToggle,
}: {
  spot: Spot;
  added: boolean;
  onSelect: () => void;
  onToggle: () => void;
}) {
  return (
    <div
      onClick={onSelect}
      className="cursor-pointer overflow-hidden rounded-2xl border border-brand-100 bg-white shadow-sm transition hover:border-brand-300"
    >
      <div className="relative aspect-[4/3] w-full bg-gray-100">
        <Image
          src={spot.image}
          alt={spot.name}
          fill
          sizes="(max-width: 768px) 50vw, 25vw"
          className="object-cover"
        />
        <span className="absolute right-2 top-2 rounded-full bg-black/70 px-2.5 py-1 text-xs font-medium text-white">
          {spot.type}
        </span>
      </div>
      <div className="p-4">
        <p className="text-sm font-medium text-brand-600">{spot.region}</p>
        <h3 className="mt-1 truncate text-base font-semibold text-gray-900">{spot.name}</h3>
        <p className="mt-1 line-clamp-1 text-xs text-gray-400">{spot.description}</p>
        <button
          onClick={(e) => {
            e.stopPropagation();
            onToggle();
          }}
          className={`mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl py-2.5 text-sm font-medium transition ${
            added ? "bg-brand-100 text-brand-700" : "bg-brand-600 text-white hover:bg-brand-700"
          }`}
        >
          {added ? (
            <>
              <X size={16} /> 담기 취소
            </>
          ) : (
            <>
              <Plus size={16} /> 담기
            </>
          )}
        </button>
      </div>
    </div>
  );
}

function SpotGrid({
  spots,
  draftIds,
  onSelect,
  onToggle,
}: {
  spots: Spot[];
  draftIds: string[];
  onSelect: (spot: Spot) => void;
  onToggle: (spot: Spot) => void;
}) {
  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
      {spots.map((spot) => (
        <SpotCard
          key={spot.id}
          spot={spot}
          added={draftIds.includes(spot.id)}
          onSelect={() => onSelect(spot)}
          onToggle={() => onToggle(spot)}
        />
      ))}
    </div>
  );
}

interface DistrictGroup {
  name: string;
  spots: Spot[];
}

// Buckets spots by which 구/군 in `province` their street address mentions,
// in the same order as PROVINCE_DISTRICTS so the sections read like a map.
// Spots whose address doesn't match any known district (shouldn't normally
// happen) land in a trailing "기타" bucket instead of disappearing.
function groupByDistrict(spots: Spot[], province: string): DistrictGroup[] {
  const districts = PROVINCE_DISTRICTS[province] ?? [];
  const buckets = new Map<string, Spot[]>();
  const other: Spot[] = [];
  spots.forEach((spot) => {
    const district = districts.find((name) => spot.description.includes(name));
    if (district) {
      if (!buckets.has(district)) buckets.set(district, []);
      buckets.get(district)!.push(spot);
    } else {
      other.push(spot);
    }
  });

  const groups = districts.filter((name) => buckets.has(name)).map((name) => ({ name, spots: buckets.get(name)! }));
  if (other.length > 0) groups.push({ name: "기타", spots: other });
  return groups;
}

const selectClass =
  "w-full rounded-xl border border-brand-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500";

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

export default function PlanBuilder() {
  const searchParams = useSearchParams();
  const addCourseId = searchParams.get("add");
  const editPlanId = searchParams.get("edit");

  const [spots, setSpots] = useState<Spot[]>([]);
  const [loading, setLoading] = useState(true);
  const [draftIds, setDraftIds] = useState<string[]>([]);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [region, setRegion] = useState<Region>(REGIONS[0]);
  const [category, setCategory] = useState<Category>(CATEGORIES[0]);
  const [concept, setConcept] = useState<Concept>(CONCEPTS[0]);
  const [isPublic, setIsPublic] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loadingEdit, setLoadingEdit] = useState(!!editPlanId);

  const [locationFilter, setLocationFilter] = useState<LocationFilter>({ province: null, district: null });
  const [filterType, setFilterType] = useState<SpotType | "전체">("전체");
  const [selectedSpot, setSelectedSpot] = useState<Spot | null>(null);

  useEffect(() => {
    const supabase = createClient();
    supabase
      .from("spots")
      .select("*")
      .order("rating", { ascending: false })
      .then(({ data, error: fetchError }) => {
        setLoading(false);
        if (fetchError) {
          setError(fetchError.message);
          return;
        }
        const loaded = (data ?? []).map(mapSpotRow);
        setSpots(loaded);

        if (addCourseId) {
          const fromCourse = loaded.filter((s) => s.courseId === addCourseId);
          if (fromCourse.length > 0) {
            setDraftIds(fromCourse.map((s) => s.id));
            setRegion(fromCourse[0].region);
          }
        }
      });
  }, [addCourseId]);

  useEffect(() => {
    if (!editPlanId) return;

    const supabase = createClient();
    supabase
      .from("plans")
      .select("title, description, region, category, concept, is_public, plan_items(position, spot_id)")
      .eq("id", editPlanId)
      .maybeSingle()
      .then(({ data, error: fetchError }) => {
        setLoadingEdit(false);
        if (fetchError || !data) {
          setError(fetchError?.message ?? "계획을 불러오지 못했어요.");
          return;
        }
        setTitle(data.title);
        setDescription(data.description ?? "");
        if (data.region) setRegion(data.region);
        if (data.category) setCategory(data.category);
        if (data.concept) setConcept(data.concept);
        setIsPublic(data.is_public);
        setDraftIds(
          (data.plan_items ?? [])
            .sort((a: any, b: any) => a.position - b.position)
            .map((item: any) => item.spot_id)
        );
      });
  }, [editPlanId]);

  const draftSpots = useMemo(
    () => draftIds.map((id) => spots.find((s) => s.id === id)).filter(Boolean) as Spot[],
    [draftIds, spots]
  );

  const [directions, setDirections] = useState<Record<string, DirectionsEntry>>({});
  const fetchedLegs = useRef<Set<string>>(new Set());

  useEffect(() => {
    for (let i = 0; i < draftSpots.length - 1; i++) {
      const from = draftSpots[i];
      const to = draftSpots[i + 1];
      if (from.latitude === null || from.longitude === null || to.latitude === null || to.longitude === null) {
        continue;
      }

      const key = `${from.id}::${to.id}`;
      if (fetchedLegs.current.has(key)) continue;
      fetchedLegs.current.add(key);

      setDirections((prev) => ({ ...prev, [key]: { status: "loading" } }));
      fetch("/api/directions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          origin: { lat: from.latitude, lng: from.longitude },
          destination: { lat: to.latitude, lng: to.longitude },
        }),
      })
        .then((res) => res.json())
        .then((data) =>
          setDirections((prev) => ({
            ...prev,
            [key]: { status: "done", car: data.car ?? null, transit: data.transit ?? null },
          }))
        )
        .catch(() => setDirections((prev) => ({ ...prev, [key]: { status: "error" } })));
    }
  }, [draftSpots]);

  // Courses that share a region were fetched from TourAPI with the same
  // keyword search, so the exact same real place often ends up saved under
  // several course ids. Collapse those to one entry for browsing — draftIds
  // still reference the original row ids, so editing/adding a whole course's
  // spots is unaffected.
  const browsableSpots = useMemo(() => {
    const seen = new Map<string, Spot>();
    spots.forEach((spot) => {
      const key = `${spot.name}__${spot.region}`;
      if (!seen.has(key)) seen.set(key, spot);
    });
    return Array.from(seen.values());
  }, [spots]);

  const filteredSpots = useMemo(
    () =>
      browsableSpots.filter((spot) => {
        // Match against the spot's real street address (always starts with
        // the full official 시/도 name), not the coarse per-city region tag —
        // that's what makes selecting a specific 구/군 actually work. District
        // names like "중구"/"동구" repeat across many cities, so a district
        // match must also require the province name — otherwise selecting
        // "대구광역시 중구" would wrongly match Seoul's or Busan's 중구 too.
        if (locationFilter.district) {
          if (
            !spot.description.includes(locationFilter.district) ||
            (locationFilter.province && !spot.description.includes(locationFilter.province))
          ) {
            return false;
          }
        } else if (locationFilter.province && !spot.description.includes(locationFilter.province)) {
          return false;
        }
        if (filterType !== "전체" && spot.type !== filterType) return false;
        return true;
      }),
    [browsableSpots, locationFilter, filterType]
  );

  // When a whole province is picked without narrowing to one district (e.g.
  // "서울특별시 전체"), the flat list gets long and mixes far-apart 구/군
  // together — group by district instead so the list reads like a map. Only
  // kicks in for provinces that actually have more than one district (see
  // RegionFilter, which hides the district picker entirely otherwise).
  const districtGroups = useMemo(() => {
    const province = locationFilter.province;
    if (!province || locationFilter.district) return null;
    if ((PROVINCE_DISTRICTS[province] ?? []).length <= 1) return null;
    return groupByDistrict(filteredSpots, province);
  }, [filteredSpots, locationFilter]);

  // With no province picked at all ("전체 지역"), nest two levels deep —
  // 서울특별시 > 종로구, 부산광역시 > 해운대구 — so browsing every real spot in
  // the country doesn't mean scrolling one giant flat grid.
  const provinceGroups = useMemo(() => {
    if (locationFilter.province) return null;

    const buckets = new Map<string, Spot[]>();
    const other: Spot[] = [];
    filteredSpots.forEach((spot) => {
      const province = PROVINCE_NAMES.find((name) => spot.description.startsWith(name));
      if (province) {
        if (!buckets.has(province)) buckets.set(province, []);
        buckets.get(province)!.push(spot);
      } else {
        other.push(spot);
      }
    });

    const groups = PROVINCE_NAMES.filter((name) => buckets.has(name)).map((province) => ({
      province,
      districtGroups: groupByDistrict(buckets.get(province)!, province),
    }));
    if (other.length > 0) {
      groups.push({ province: "기타", districtGroups: [{ name: "기타", spots: other }] });
    }
    return groups;
  }, [filteredSpots, locationFilter]);

  function addToDraft(spot: Spot) {
    setDraftIds((prev) => {
      if (prev.includes(spot.id)) return prev;
      if (prev.length === 0) setRegion(spot.region);
      return [...prev, spot.id];
    });
  }

  function removeFromDraft(spotId: string) {
    setDraftIds((prev) => prev.filter((id) => id !== spotId));
  }

  function toggleDraft(spot: Spot) {
    if (draftIds.includes(spot.id)) removeFromDraft(spot.id);
    else addToDraft(spot);
  }

  async function finishPlan() {
    setError(null);
    if (!title.trim()) {
      setError("여행 계획 이름을 입력해주세요.");
      return;
    }
    if (draftIds.length === 0) {
      setError("장소를 1개 이상 담아주세요.");
      return;
    }

    setSaving(true);
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      setSaving(false);
      setError("로그인이 필요해요.");
      return;
    }

    const planFields = {
      title,
      description: description.trim() || null,
      region,
      category,
      concept,
      is_public: isPublic,
    };

    let planId = editPlanId;

    if (editPlanId) {
      const { error: updateError } = await supabase
        .from("plans")
        .update(planFields)
        .eq("id", editPlanId);

      if (updateError) {
        setSaving(false);
        setError(updateError.message);
        return;
      }

      const { error: deleteError } = await supabase
        .from("plan_items")
        .delete()
        .eq("plan_id", editPlanId);

      if (deleteError) {
        setSaving(false);
        setError(deleteError.message);
        return;
      }
    } else {
      const { data: plan, error: planError } = await supabase
        .from("plans")
        .insert({ ...planFields, user_id: user.id })
        .select()
        .single();

      if (planError || !plan) {
        setSaving(false);
        setError(planError?.message ?? "계획 저장에 실패했어요.");
        return;
      }
      planId = plan.id;
    }

    const { error: itemsError } = await supabase.from("plan_items").insert(
      draftIds.map((spotId, position) => ({
        plan_id: planId,
        user_id: user.id,
        spot_id: spotId,
        position,
      }))
    );

    setSaving(false);
    if (itemsError) {
      setError(itemsError.message);
      return;
    }

    window.location.assign("/trips");
  }

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1fr_360px]">
      <div>
        <h1 className="mb-2 font-heading text-2xl text-brand-800 md:text-3xl">
          {editPlanId ? "계획 수정하기" : "계획짜기"}
        </h1>
        <p className="mb-6 text-brand-900/60">
          실제 명소·맛집·놀거리를 하나하나 담고 연결해서 나만의 여행 코스를 만들어보세요.
        </p>

        {(loading || loadingEdit) && <p className="text-brand-900/50">불러오는 중...</p>}

        <div className="mb-6 flex flex-col gap-3">
          <RegionFilter onChange={setLocationFilter} />

          <div className="flex flex-wrap items-center gap-2">
            <span className="w-14 shrink-0 text-sm font-medium text-brand-900/50">유형</span>
            <button
              onClick={() => setFilterType("전체")}
              className={`rounded-full border px-3 py-1 text-sm font-medium transition ${
                filterType === "전체"
                  ? "border-brand-600 bg-brand-50 text-brand-700"
                  : "border-brand-200 text-brand-900/50 hover:border-brand-400"
              }`}
            >
              전체
            </button>
            {SPOT_TYPES.map((t) => (
              <button
                key={t}
                onClick={() => setFilterType(t)}
                className={`rounded-full border px-3 py-1 text-sm font-medium transition ${
                  filterType === t
                    ? "border-brand-600 bg-brand-50 text-brand-700"
                    : "border-brand-200 text-brand-900/50 hover:border-brand-400"
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        <p className="mb-4 text-sm text-brand-900/40">{filteredSpots.length}곳</p>

        {provinceGroups ? (
          <div className="flex flex-col gap-10">
            {provinceGroups.map((group) => {
              const total = group.districtGroups.reduce((sum, d) => sum + d.spots.length, 0);
              return (
                <div key={group.province}>
                  <h2 className="mb-4 flex items-center gap-2 font-heading text-xl text-brand-900">
                    {group.province}
                    <span className="text-sm font-normal text-brand-900/40">{total}곳</span>
                  </h2>
                  {group.districtGroups.length === 1 ? (
                    <SpotGrid
                      spots={group.districtGroups[0].spots}
                      draftIds={draftIds}
                      onSelect={setSelectedSpot}
                      onToggle={toggleDraft}
                    />
                  ) : (
                    <div className="flex flex-col gap-6">
                      {group.districtGroups.map((district) => (
                        <div key={district.name}>
                          <h3 className="mb-3 flex items-center gap-2 font-heading text-base text-brand-800">
                            {district.name}
                            <span className="text-sm font-normal text-brand-900/40">
                              {district.spots.length}곳
                            </span>
                          </h3>
                          <SpotGrid
                            spots={district.spots}
                            draftIds={draftIds}
                            onSelect={setSelectedSpot}
                            onToggle={toggleDraft}
                          />
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
            {provinceGroups.length === 0 && (
              <p className="text-sm text-brand-900/40">
                이 조건에 맞는 장소가 없어요. 다른 지역/유형을 선택해보세요.
              </p>
            )}
          </div>
        ) : districtGroups ? (
          <div className="flex flex-col gap-8">
            {districtGroups.map((group) => (
              <div key={group.name}>
                <h3 className="mb-3 flex items-center gap-2 font-heading text-lg text-brand-800">
                  {group.name}
                  <span className="text-sm font-normal text-brand-900/40">{group.spots.length}곳</span>
                </h3>
                <SpotGrid
                  spots={group.spots}
                  draftIds={draftIds}
                  onSelect={setSelectedSpot}
                  onToggle={toggleDraft}
                />
              </div>
            ))}
            {districtGroups.length === 0 && (
              <p className="text-sm text-brand-900/40">
                이 조건에 맞는 장소가 없어요. 다른 지역/유형을 선택해보세요.
              </p>
            )}
          </div>
        ) : (
          <>
            <SpotGrid
              spots={filteredSpots}
              draftIds={draftIds}
              onSelect={setSelectedSpot}
              onToggle={toggleDraft}
            />
            {!loading && filteredSpots.length === 0 && (
              <p className="text-sm text-brand-900/40">
                이 조건에 맞는 장소가 없어요. 다른 지역/유형을 선택해보세요.
              </p>
            )}
          </>
        )}
      </div>

      <aside className="h-fit rounded-2xl border border-brand-100 bg-white p-6 shadow-sm lg:sticky lg:top-24">
        <h2 className="font-heading text-lg text-brand-800">내 계획 ({draftSpots.length})</h2>

        <div className="mt-4 flex flex-col gap-3">
          {draftSpots.length === 0 && (
            <p className="text-sm text-brand-900/40">담은 장소가 여기에 순서대로 표시돼요.</p>
          )}
          {draftSpots.map((spot, idx) => (
            <div key={spot.id}>
              <div className="flex items-center justify-between gap-2 rounded-xl bg-brand-50 px-3 py-2">
                <span className="flex items-center gap-2 truncate text-sm text-brand-800">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-brand-600 text-xs font-bold text-white">
                    {idx + 1}
                  </span>
                  <span className="truncate">{spot.name}</span>
                </span>
                <button
                  onClick={() => removeFromDraft(spot.id)}
                  aria-label={`${spot.name} 제거`}
                  className="shrink-0 text-brand-500 hover:text-brand-700"
                >
                  <X size={16} />
                </button>
              </div>
              {idx < draftSpots.length - 1 && (
                <RouteLeg
                  from={spot}
                  to={draftSpots[idx + 1]}
                  entry={directions[`${spot.id}::${draftSpots[idx + 1].id}`]}
                />
              )}
            </div>
          ))}
        </div>

        <input
          type="text"
          placeholder="여행 계획 이름 (예: 제주 힐링 3박 4일)"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className={`${selectClass} mt-5`}
        />

        <textarea
          placeholder="한 줄 소개 (예: 능선 따라 걷는 반나절 코스)"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={2}
          className={`${selectClass} mt-3 resize-none`}
        />

        <div className="mt-3 grid grid-cols-3 gap-2">
          <select
            value={region}
            onChange={(e) => setRegion(e.target.value as Region)}
            className={selectClass}
          >
            {REGIONS.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as Category)}
            className={selectClass}
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <select
            value={concept}
            onChange={(e) => setConcept(e.target.value as Concept)}
            className={selectClass}
          >
            {CONCEPTS.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <label className="mt-4 flex items-center gap-2 text-sm text-brand-800">
          <input
            type="checkbox"
            checked={isPublic}
            onChange={(e) => setIsPublic(e.target.checked)}
            className="h-4 w-4 rounded border-brand-300 text-brand-600 focus:ring-brand-500"
          />
          다른 사람들에게 공개로 공유하기
        </label>
        <p className="mt-1 text-xs text-brand-900/40">
          {isPublic
            ? "공개하면 여행하기 페이지에서 다른 사람들이 보고 좋아요를 누를 수 있어요."
            : "비공개로 두면 나만 볼 수 있어요. 나중에 여행하기 페이지에서 공개로 전환할 수 있어요."}
        </p>

        {error && <p className="mt-2 text-sm text-red-500">{error}</p>}

        <button
          onClick={finishPlan}
          disabled={saving}
          className="mt-4 w-full rounded-xl bg-brand-600 py-3 text-sm font-medium text-white transition hover:bg-brand-700 disabled:opacity-50"
        >
          {saving ? "저장 중..." : editPlanId ? "수정 완료" : "여행 계획 완성하기"}
        </button>
      </aside>

      {selectedSpot && (
        <SpotDetailModal
          spot={selectedSpot}
          added={draftIds.includes(selectedSpot.id)}
          onToggle={() =>
            draftIds.includes(selectedSpot.id)
              ? removeFromDraft(selectedSpot.id)
              : addToDraft(selectedSpot)
          }
          onClose={() => setSelectedSpot(null)}
          onSelectSpot={setSelectedSpot}
        />
      )}
    </div>
  );
}
