// Pulls real attraction/restaurant/activity data from the Korea Tourism
// Organization's public TourAPI (data.go.kr) and rewrites the `spots` insert
// block in supabase/seed_real_spots.sql with it.
//
// Spots are fetched per REGION, not per course — a spot is a real place
// first; a "course" is just a bundle of spots someone picked later. Each
// region is searched once per type, so the same real place is never saved
// twice. The 8 regions that already have curated courses (see
// COURSES_BY_REGION) get some of their results assigned a course_id so
// those courses keep a fixed 6-stop route; everything else — including
// regions with no course at all, like 인천 — goes into the shared spot pool
// with course_id = null, for anyone to pick from directly in 계획짜기.
//
// Usage:
//   1. Get a free service key: data.go.kr -> sign up -> apply for
//      "한국관광공사_국문 관광정보 서비스_GW (TourAPI 4.0)" -> approval is instant
//      (may take up to ~1hr to actually start working on the gateway).
//   2. TOUR_API_KEY=your-decoding-key node scripts/fetch-tour-api.cjs
//   3. Review the regenerated supabase/seed_real_spots.sql, then apply it:
//      docker exec -i supabase_db_wherewego psql -U postgres -d postgres < supabase/seed_real_spots.sql
//
// Only public, government-provided tourism data is used (title, address,
// overview, official photo) — safe to display without copyright concerns.

const fs = require("fs");
const path = require("path");
const https = require("https");

const SERVICE_KEY = process.env.TOUR_API_KEY;
if (!SERVICE_KEY) {
  console.error("Set TOUR_API_KEY first, e.g.:\n  TOUR_API_KEY=xxxx node scripts/fetch-tour-api.cjs");
  process.exit(1);
}

const BASE = "https://apis.data.go.kr/B551011/KorService2";

// Every region we want real spot data for. The first 8 already have curated
// courses; the rest are pool-only (course_id stays null).
const REGIONS = [
  "제주", "부산", "경주", "강릉", "여수", "전주", "속초", "서울",
  "인천", "대구", "대전", "광주", "울산", "춘천", "안동", "통영",
  "세종", "수원", "청주", "천안",
];

// Which of our 24 curated courses live in each region — those courses get a
// slice of that region's fetched spots assigned via course_id, round-robin,
// so each course still ends up with a fixed, non-duplicated 6-stop route.
const COURSES_BY_REGION = {
  제주: ["c1", "c9", "c17"],
  부산: ["c2", "c10", "c18"],
  경주: ["c3", "c11", "c19"],
  강릉: ["c4", "c12", "c20"],
  여수: ["c5", "c13", "c21"],
  전주: ["c6", "c14", "c22"],
  속초: ["c7", "c15", "c23"],
  서울: ["c8", "c16", "c24"],
};

// TourAPI contentTypeId -> our spot type enum.
const CONTENT_TYPES_BY_SPOT_TYPE = { 명소: [12, 14], 맛집: [39], 놀거리: [28, 15] };

function getOnce(url) {
  return new Promise((resolve, reject) => {
    https
      .get(url, (res) => {
        let data = "";
        res.on("data", (c) => (data += c));
        res.on("end", () => {
          try {
            resolve(JSON.parse(data));
          } catch {
            reject(new Error(`Non-JSON response (status ${res.statusCode}): ${data.slice(0, 300)}`));
          }
        });
      })
      .on("error", reject);
  });
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

// TourAPI occasionally returns a transient 503/non-JSON blip under load —
// retry a few times with backoff instead of losing the whole run over it.
async function get(url, attempt = 1) {
  try {
    return await getOnce(url);
  } catch (err) {
    if (attempt >= 4) throw err;
    const delay = 1000 * attempt;
    console.warn(`  (retrying after transient error: ${err.message.slice(0, 80)}, wait ${delay}ms)`);
    await sleep(delay);
    return get(url, attempt + 1);
  }
}

async function searchKeyword(regionName, contentTypeId) {
  const url =
    `${BASE}/searchKeyword2?serviceKey=${SERVICE_KEY}&MobileOS=ETC&MobileApp=WhereWeGo` +
    `&_type=json&arrange=O&numOfRows=15&contentTypeId=${contentTypeId}` +
    `&keyword=${encodeURIComponent(regionName)}`;

  const json = await get(url);
  const header = json?.response?.header;
  if (header && header.resultCode !== "0000") {
    throw new Error(`TourAPI error: ${header.resultCode} ${header.resultMsg}`);
  }
  const items = json?.response?.body?.items?.item;
  if (!items) return [];
  return Array.isArray(items) ? items : [items];
}

async function fetchOverview(contentId, contentTypeId) {
  const url =
    `${BASE}/detailCommon2?serviceKey=${SERVICE_KEY}&MobileOS=ETC&MobileApp=WhereWeGo` +
    `&_type=json&contentId=${contentId}&contentTypeId=${contentTypeId}` +
    `&defaultYN=Y&overviewYN=Y&firstImageYN=N&addrinfoYN=N&mapinfoYN=N`;
  try {
    const json = await get(url);
    const item = json?.response?.body?.items?.item;
    const row = Array.isArray(item) ? item[0] : item;
    return row?.overview ? row.overview.replace(/<[^>]+>/g, "").trim() : "";
  } catch {
    return "";
  }
}

// Extra gallery photos for the detail popup slideshow (up to 4, on top of
// the single cover photo already in spots.image).
async function fetchGalleryImages(contentId) {
  const url =
    `${BASE}/detailImage2?serviceKey=${SERVICE_KEY}&MobileOS=ETC&MobileApp=WhereWeGo` +
    `&_type=json&contentId=${contentId}&imageYN=Y&numOfRows=4`;
  try {
    const json = await get(url);
    const item = json?.response?.body?.items?.item;
    const rows = item ? (Array.isArray(item) ? item : [item]) : [];
    return rows.map((r) => r.originimgurl).filter(Boolean);
  } catch {
    return [];
  }
}

// Type-specific "recommended" facts pulled from detailIntro2 — never
// invented, only ever real fields the business/organizer registered with
// TourAPI. If a field is blank for a given spot, it contributes nothing.
async function fetchHighlights(contentId, contentTypeId) {
  const url =
    `${BASE}/detailIntro2?serviceKey=${SERVICE_KEY}&MobileOS=ETC&MobileApp=WhereWeGo` +
    `&_type=json&contentId=${contentId}&contentTypeId=${contentTypeId}`;
  let item;
  try {
    const json = await get(url);
    const raw = json?.response?.body?.items?.item;
    item = Array.isArray(raw) ? raw[0] : raw;
  } catch {
    return [];
  }
  if (!item) return [];

  const clean = (s) => (s || "").replace(/<[^>]+>/g, "").trim();
  const splitList = (s) =>
    clean(s)
      .split(/[\n,\/·|]+/)
      .map((x) => x.trim())
      .filter(Boolean);

  let category = "";
  let items = [];

  if (contentTypeId === 39) {
    // 음식점: 대표메뉴 (등록된 실제 메뉴) -> 인기 메뉴 TOP 1/2/3
    category = "인기 메뉴";
    items = splitList(item.firstmenu || item.treatmenu).slice(0, 3);
  } else if (contentTypeId === 12) {
    // 관광지: 체험안내(실제 체험/볼거리 설명)
    category = "체험 안내";
    items = clean(item.expguide)
      .split(/[\n.]+/)
      .map((x) => x.trim())
      .filter((x) => x.length > 1)
      .slice(0, 3);
  } else if (contentTypeId === 14) {
    // 문화시설: 관람 소요시간/할인 정보
    category = "관람 안내";
    if (clean(item.spendtime)) items.push(`관람 소요시간 ${clean(item.spendtime)}`);
    if (clean(item.discountinfo)) items.push(clean(item.discountinfo));
    items = items.slice(0, 3);
  } else if (contentTypeId === 28) {
    // 레포츠: 이용시간/예약/체험연령
    category = "이용 안내";
    if (clean(item.usetimeleports)) items.push(`이용시간 ${clean(item.usetimeleports)}`);
    if (clean(item.reservation)) items.push(`예약 ${clean(item.reservation)}`);
    if (clean(item.expagerangeleports)) items.push(`체험연령 ${clean(item.expagerangeleports)}`);
    items = items.slice(0, 3);
  } else if (contentTypeId === 15) {
    // 축제행사: 실제 프로그램 구성
    category = "프로그램";
    items = splitList(item.program).slice(0, 3);
  }

  return items.map((text, idx) => ({ category, item: text, position: idx }));
}

function sqlStr(v) {
  return `'${String(v).replace(/'/g, "''")}'`;
}
function sqlOrNull(v) {
  return v === null || v === undefined ? "NULL" : sqlStr(v);
}

// Fetches every candidate for one region+type, deduped by TourAPI contentId,
// with real overview text and a real photo.
async function collectCandidates(region, type) {
  const seen = new Map();
  for (const contentTypeId of CONTENT_TYPES_BY_SPOT_TYPE[type]) {
    const items = await searchKeyword(region, contentTypeId);
    await sleep(150);
    for (const item of items) {
      if (!item.firstimage || seen.has(item.contentid)) continue;
      seen.set(item.contentid, { ...item, __contentTypeId: contentTypeId });
    }
  }
  return Array.from(seen.values());
}

function numOrNull(v) {
  const n = Number(v);
  return v && Number.isFinite(n) ? n : "NULL";
}

function writeSeedFile(spotRows) {
  const rows = spotRows.map(
    (s) =>
      `  (${sqlStr(s.id)}, ${sqlOrNull(s.courseId)}, ${sqlStr(s.name)}, ${sqlStr(s.type)}, ${sqlStr(s.region)}, ${sqlStr(s.image)}, ${sqlStr(s.description)}, ${s.rating}, ${s.position}, ${numOrNull(s.latitude)}, ${numOrNull(s.longitude)})`
  );

  const outPath = path.join(__dirname, "..", "supabase", "seed_real_spots.sql");
  const sql = [
    "-- Generated by scripts/fetch-tour-api.cjs from the 한국관광공사 TourAPI (public data).",
    "delete from spots;",
    "",
    "insert into spots (id, course_id, name, type, region, image, description, rating, position, latitude, longitude) values",
    rows.join(",\n") + ";",
    "",
  ].join("\n");

  fs.writeFileSync(outPath, sql);

  const imageRows = spotRows.flatMap((s) =>
    (s.images ?? []).map((url, idx) => `  (${sqlStr(s.id)}, ${sqlStr(url)}, ${idx})`)
  );

  const imagesOutPath = path.join(__dirname, "..", "supabase", "seed_real_spot_images.sql");
  const imagesSql = [
    "-- Generated by scripts/fetch-tour-api.cjs from the 한국관광공사 TourAPI (public data).",
    "delete from spot_images;",
    "",
    imageRows.length > 0
      ? ["insert into spot_images (spot_id, url, position) values", imageRows.join(",\n") + ";"].join("\n")
      : "-- (no gallery images fetched)",
    "",
  ].join("\n");

  fs.writeFileSync(imagesOutPath, imagesSql);

  const highlightRows = spotRows.flatMap((s) =>
    (s.highlights ?? []).map(
      (h) => `  (${sqlStr(s.id)}, ${sqlStr(h.category)}, ${sqlStr(h.item)}, ${h.position})`
    )
  );

  const highlightsOutPath = path.join(__dirname, "..", "supabase", "seed_real_spot_highlights.sql");
  const highlightsSql = [
    "-- Generated by scripts/fetch-tour-api.cjs from the 한국관광공사 TourAPI (public data).",
    "delete from spot_highlights;",
    "",
    highlightRows.length > 0
      ? [
          "insert into spot_highlights (spot_id, category, item, position) values",
          highlightRows.join(",\n") + ";",
        ].join("\n")
      : "-- (no highlights fetched)",
    "",
  ].join("\n");

  fs.writeFileSync(highlightsOutPath, highlightsSql);
}

async function main() {
  const spotRows = [];
  const failedRegions = [];

  for (const region of REGIONS) {
    console.log(`Fetching ${region}...`);
    const courseIds = COURSES_BY_REGION[region] ?? [];
    const perCoursePosition = Object.fromEntries(courseIds.map((id) => [id, 0]));
    let poolIndex = 0;

    try {
      for (const type of ["명소", "맛집", "놀거리"]) {
        const candidates = await collectCandidates(region, type);
        // Enough for every course sharing this region to get 2 distinct
        // spots of this type, plus a handful left over for the pool.
        const needed = courseIds.length * 2 + 4;
        const picked = candidates.slice(0, Math.min(needed, candidates.length));

        for (let i = 0; i < picked.length; i++) {
          const item = picked[i];
          const overview = await fetchOverview(item.contentid, item.__contentTypeId);
          await sleep(120);
          const gallery = await fetchGalleryImages(item.contentid);
          await sleep(120);
          const highlights = await fetchHighlights(item.contentid, item.__contentTypeId);
          await sleep(120);

          const name = item.title.replace(/<[^>]+>/g, "").trim();
          const description = (overview || item.addr1 || `${region}의 ${type}`).slice(0, 300);
          const rating = (4 + (i % 3) * 0.3).toFixed(1);

          // First `courseIds.length * 2` results (2 per course) get assigned
          // to a course round-robin; the rest go into the shared pool.
          const courseSlot = Math.floor(i / 2);
          const isCourseAssigned =
            courseIds.length > 0 && courseSlot < courseIds.length && i < courseIds.length * 2;

          if (isCourseAssigned) {
            const courseId = courseIds[courseSlot];
            perCoursePosition[courseId] += 1;
            spotRows.push({
              id: `${courseId}-${type}-${perCoursePosition[courseId]}`,
              courseId,
              name,
              type,
              region,
              image: item.firstimage,
              description,
              rating,
              position: perCoursePosition[courseId],
              latitude: item.mapy,
              longitude: item.mapx,
              images: gallery,
              highlights,
            });
          } else {
            poolIndex += 1;
            spotRows.push({
              id: `real-${region}-${type}-${poolIndex}`,
              courseId: null,
              name,
              type,
              region,
              image: item.firstimage,
              description,
              rating,
              position: 0,
              latitude: item.mapy,
              longitude: item.mapx,
              images: gallery,
              highlights,
            });
          }
        }
      }

      console.log(`  -> ${spotRows.filter((s) => s.region === region).length} spots`);
    } catch (err) {
      console.error(`  !! giving up on ${region} after retries: ${err.message}`);
      failedRegions.push(region);
    }

    // Persist after every region so a later failure doesn't lose progress.
    writeSeedFile(spotRows);
  }

  if (spotRows.length === 0) {
    console.error("No spots fetched — check TOUR_API_KEY and try again.");
    process.exit(1);
  }

  console.log(`\nWrote ${spotRows.length} real spots to supabase/seed_real_spots.sql`);
  const withCourse = spotRows.filter((s) => s.courseId).length;
  console.log(`  (${withCourse} assigned to courses, ${spotRows.length - withCourse} in the standalone pool)`);
  const totalImages = spotRows.reduce((sum, s) => sum + (s.images?.length ?? 0), 0);
  console.log(`  and ${totalImages} gallery photos to supabase/seed_real_spot_images.sql`);
  const totalHighlights = spotRows.reduce((sum, s) => sum + (s.highlights?.length ?? 0), 0);
  console.log(`  and ${totalHighlights} highlights to supabase/seed_real_spot_highlights.sql`);
  if (failedRegions.length > 0) {
    console.log(`  Skipped regions (retry these later): ${failedRegions.join(", ")}`);
  }
}

main();
