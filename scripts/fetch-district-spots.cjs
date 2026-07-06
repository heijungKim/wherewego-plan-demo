// Fills in 구/군 that the original broad fetch-tour-api.cjs run under-covered.
// That script searched TourAPI with keyword=region (e.g. "서울") once per
// content type — a single flat text search, so results cluster wherever
// TourAPI's own relevance ranking happens to point, and nothing checks the
// returned address actually sits inside the target province. In practice a
// handful of Seoul-tagged spots turned out to be golf ranges in 경기도 whose
// *name* just contained "서울". Keyword search per-district turned out to be
// just as unreliable (many 구 return zero results even though real spots
// exist there — TourAPI's keyword match is closer to a title/relevance
// search than a geographic one). This script instead uses TourAPI's actual
// area hierarchy: areaCode2 resolves each 구/군 to its official sigunguCode,
// then areaBasedList2(areaCode, sigunguCode, contentTypeId) returns every
// registered spot actually filed under that district — a real geographic
// listing, not a text guess.
//
// Purely additive: parses existing seed_real_spots.sql as opaque text and
// appends new rows before the closing ";" — it never rewrites or re-orders
// existing rows, so spot ids already referenced by reviews/highlights/images
// are untouched.
//
// Usage:
//   TOUR_API_KEY=xxx node scripts/fetch-district-spots.cjs <region> <province> [district]
//   e.g. TOUR_API_KEY=xxx node scripts/fetch-district-spots.cjs 서울 서울특별시
//
// Some REGIONS values (경주, 강릉, 여수, 전주, 속초, 춘천, 안동, 통영, 수원,
// 청주, 천안) are a single city inside a larger province, not the whole
// province — passing the province alone would tag other cities' spots with
// the wrong region. For those, pass the specific 시/군 as a third argument
// to scope collection to just that one sigungu:
//   e.g. TOUR_API_KEY=xxx node scripts/fetch-district-spots.cjs 경주 경상북도 경주시

const fs = require("fs");
const path = require("path");
const https = require("https");

const SERVICE_KEY = process.env.TOUR_API_KEY;
if (!SERVICE_KEY) {
  console.error("Set TOUR_API_KEY first, e.g.:\n  TOUR_API_KEY=xxxx node scripts/fetch-district-spots.cjs 서울 서울특별시");
  process.exit(1);
}

const [, , region, province, districtScope] = process.argv;
if (!region || !province) {
  console.error("Usage: node scripts/fetch-district-spots.cjs <region> <province> [district[,district2,...]]\n  e.g. node scripts/fetch-district-spots.cjs 서울 서울특별시\n  e.g. node scripts/fetch-district-spots.cjs 경주 경상북도 경주시\n  e.g. node scripts/fetch-district-spots.cjs 광주 전남광주통합특별시 동구,서구,남구,북구,광산구");
  process.exit(1);
}

const BASE = "https://apis.data.go.kr/B551011/KorService2";
const CONTENT_TYPES_BY_SPOT_TYPE = { 명소: [12, 14], 맛집: [39], 놀거리: [28, 15] };
// Capped per district/category to keep data volume proportionate to the rest
// of the app's regions and avoid burning through TourAPI's daily quota (an
// earlier uncapped run against 서울 hit the quota wall before finishing).
const MAX_NEW_PER_DISTRICT_TYPE = 3;
const PAGE_SIZE = 100;
const MAX_PAGES = 20; // safety ceiling (2000 items) against a runaway paginator

// Same 17-province -> 구/군 table as src/lib/filters.ts (duplicated here
// since this is a standalone Node script, matching how fetch-tour-api.cjs
// already duplicates its own small lookup tables independently of src/).
const PROVINCE_DISTRICTS = {
  서울특별시: [
    "종로구", "중구", "용산구", "성동구", "광진구", "동대문구", "중랑구", "성북구",
    "강북구", "도봉구", "노원구", "은평구", "서대문구", "마포구", "양천구", "강서구",
    "구로구", "금천구", "영등포구", "동작구", "관악구", "서초구", "강남구", "송파구",
    "강동구",
  ],
  부산광역시: [
    "중구", "서구", "동구", "영도구", "부산진구", "동래구", "남구", "북구",
    "해운대구", "사하구", "금정구", "강서구", "연제구", "수영구", "사상구", "기장군",
  ],
  대구광역시: ["중구", "동구", "서구", "남구", "북구", "수성구", "달서구", "달성군", "군위군"],
  인천광역시: ["중구", "동구", "미추홀구", "연수구", "남동구", "부평구", "계양구", "서구", "강화군", "옹진군"],
  대전광역시: ["동구", "중구", "서구", "유성구", "대덕구"],
  울산광역시: ["중구", "남구", "동구", "북구", "울주군"],
  세종특별자치시: ["세종특별자치시"],
  경기도: [
    "수원시", "성남시", "의정부시", "안양시", "부천시", "광명시", "평택시", "동두천시",
    "안산시", "고양시", "과천시", "구리시", "남양주시", "오산시", "시흥시", "군포시",
    "의왕시", "하남시", "용인시", "파주시", "이천시", "안성시", "김포시", "화성시",
    "광주시", "양주시", "포천시", "여주시", "연천군", "가평군", "양평군",
  ],
  강원특별자치도: [
    "춘천시", "원주시", "강릉시", "동해시", "태백시", "속초시", "삼척시", "홍천군",
    "횡성군", "영월군", "평창군", "정선군", "철원군", "화천군", "양구군", "인제군",
    "고성군", "양양군",
  ],
  충청북도: ["청주시", "충주시", "제천시", "보은군", "옥천군", "영동군", "증평군", "진천군", "괴산군", "음성군", "단양군"],
  충청남도: [
    "천안시", "공주시", "보령시", "아산시", "서산시", "논산시", "계룡시", "당진시",
    "금산군", "부여군", "서천군", "청양군", "홍성군", "예산군", "태안군",
  ],
  전북특별자치도: [
    "전주시", "군산시", "익산시", "정읍시", "남원시", "김제시", "완주군", "진안군",
    "무주군", "장수군", "임실군", "순창군", "고창군", "부안군",
  ],
  전남광주통합특별시: [
    "동구", "서구", "남구", "북구", "광산구",
    "목포시", "여수시", "순천시", "나주시", "광양시", "담양군", "곡성군", "구례군",
    "고흥군", "보성군", "화순군", "장흥군", "강진군", "해남군", "영암군", "무안군",
    "함평군", "영광군", "장성군", "완도군", "진도군", "신안군",
  ],
  경상북도: [
    "포항시", "경주시", "김천시", "안동시", "구미시", "영주시", "영천시", "상주시",
    "문경시", "경산시", "의성군", "청송군", "영양군", "영덕군", "청도군", "고령군",
    "성주군", "칠곡군", "예천군", "봉화군", "울진군", "울릉군",
  ],
  경상남도: [
    "창원시", "진주시", "통영시", "사천시", "김해시", "밀양시", "거제시", "양산시",
    "의령군", "함안군", "창녕군", "고성군", "남해군", "하동군", "산청군", "함양군",
    "거창군", "합천군",
  ],
  제주특별자치도: ["제주시", "서귀포시"],
};

if (!PROVINCE_DISTRICTS[province]) {
  console.error(`Unknown province "${province}". Known: ${Object.keys(PROVINCE_DISTRICTS).join(", ")}`);
  process.exit(1);
}

// TourAPI's own top-level area codes — stable/standard, not expected to
// change. Only 서울 (1) has been exercised by this script so far; the rest
// are best-effort for when this gets reused on other regions.
const PROVINCE_AREA_CODE = {
  서울특별시: 1,
  인천광역시: 2,
  대전광역시: 3,
  대구광역시: 4,
  부산광역시: 6,
  울산광역시: 7,
  세종특별자치시: 8,
  경기도: 31,
  강원특별자치도: 32,
  충청북도: 33,
  충청남도: 34,
  경상북도: 35,
  경상남도: 36,
  전북특별자치도: 37,
  전남광주통합특별시: 38,
  제주특별자치도: 39,
};

const areaCode = PROVINCE_AREA_CODE[province];
if (!areaCode) {
  console.error(`No known TourAPI areaCode for "${province}" yet — add it to PROVINCE_AREA_CODE first.`);
  process.exit(1);
}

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
async function get(url, attempt = 1) {
  try {
    return await getOnce(url);
  } catch (err) {
    if (attempt >= 4) throw err;
    const delay = 1000 * attempt;
    console.warn(`    (retrying after transient error: ${err.message.slice(0, 80)}, wait ${delay}ms)`);
    await sleep(delay);
    return get(url, attempt + 1);
  }
}

async function fetchSigunguCodes(areaCode) {
  const url =
    `${BASE}/areaCode2?serviceKey=${SERVICE_KEY}&MobileOS=ETC&MobileApp=WhereWeGo` +
    `&_type=json&areaCode=${areaCode}&numOfRows=100`;
  const json = await get(url);
  const items = json?.response?.body?.items?.item;
  const rows = items ? (Array.isArray(items) ? items : [items]) : [];
  const byName = new Map();
  for (const row of rows) byName.set(row.name, row.code);
  return byName;
}

async function areaBasedListPage(areaCode, sigunguCode, contentTypeId, pageNo) {
  const url =
    `${BASE}/areaBasedList2?serviceKey=${SERVICE_KEY}&MobileOS=ETC&MobileApp=WhereWeGo` +
    `&_type=json&arrange=O&numOfRows=${PAGE_SIZE}&pageNo=${pageNo}&contentTypeId=${contentTypeId}` +
    `&areaCode=${areaCode}&sigunguCode=${sigunguCode}`;
  const json = await get(url);
  const header = json?.response?.header;
  if (header && header.resultCode !== "0000") {
    throw new Error(`TourAPI error: ${header.resultCode} ${header.resultMsg}`);
  }
  const body = json?.response?.body;
  const items = body?.items?.item;
  const rows = items ? (Array.isArray(items) ? items : [items]) : [];
  return { rows, totalCount: Number(body?.totalCount) || rows.length };
}

// Stops paging once there are comfortably more raw rows than
// MAX_NEW_PER_DISTRICT_TYPE could ever need (the caller still dedupes/filters
// down further) — a capped run has no reason to page through a 193-item
// district when 3 candidates is the whole budget.
async function areaBasedList(areaCode, sigunguCode, contentTypeId) {
  const enough = Number.isFinite(MAX_NEW_PER_DISTRICT_TYPE)
    ? MAX_NEW_PER_DISTRICT_TYPE * 5
    : Infinity;
  const all = [];
  let pageNo = 1;
  while (pageNo <= MAX_PAGES) {
    const { rows, totalCount } = await areaBasedListPage(areaCode, sigunguCode, contentTypeId, pageNo);
    all.push(...rows);
    if (rows.length === 0 || all.length >= totalCount || all.length >= enough) break;
    pageNo++;
    await sleep(400);
  }
  return all;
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
  const splitList = (s) => clean(s).split(/[\n,\/·|]+/).map((x) => x.trim()).filter(Boolean);

  let category = "";
  let items = [];
  if (contentTypeId === 39) {
    category = "인기 메뉴";
    items = splitList(item.firstmenu || item.treatmenu).slice(0, 3);
  } else if (contentTypeId === 12) {
    category = "체험 안내";
    items = clean(item.expguide).split(/[\n.]+/).map((x) => x.trim()).filter((x) => x.length > 1).slice(0, 3);
  } else if (contentTypeId === 14) {
    category = "관람 안내";
    if (clean(item.spendtime)) items.push(`관람 소요시간 ${clean(item.spendtime)}`);
    if (clean(item.discountinfo)) items.push(clean(item.discountinfo));
    items = items.slice(0, 3);
  } else if (contentTypeId === 28) {
    category = "이용 안내";
    if (clean(item.usetimeleports)) items.push(`이용시간 ${clean(item.usetimeleports)}`);
    if (clean(item.reservation)) items.push(`예약 ${clean(item.reservation)}`);
    if (clean(item.expagerangeleports)) items.push(`체험연령 ${clean(item.expagerangeleports)}`);
    items = items.slice(0, 3);
  } else if (contentTypeId === 15) {
    category = "프로그램";
    items = splitList(item.program).slice(0, 3);
  }
  return items.map((text, idx) => ({ category, item: text, position: idx }));
}

function sqlStr(v) {
  return `'${String(v).replace(/'/g, "''")}'`;
}
function numOrNull(v) {
  const n = Number(v);
  return v && Number.isFinite(n) ? n : "NULL";
}

// Parses just enough (id, name) from the existing spots file to dedupe
// against and to find the next free pool index per region+type.
function parseExisting(sql) {
  const rowRe = /\(\s*'((?:[^']|'')*)'\s*,\s*(?:NULL|'(?:[^']|'')*')\s*,\s*'((?:[^']|'')*)'/g;
  const unescape = (s) => s.replace(/''/g, "'");
  const rows = [];
  let m;
  while ((m = rowRe.exec(sql))) {
    rows.push({ id: unescape(m[1]), name: unescape(m[2]) });
  }
  return rows;
}

function nextPoolIndex(existingIds, region, type) {
  const prefix = `real-${region}-${type}-`;
  let max = 0;
  for (const id of existingIds) {
    if (id.startsWith(prefix)) {
      const n = Number(id.slice(prefix.length));
      if (Number.isFinite(n) && n > max) max = n;
    }
  }
  return max;
}

function appendRows(filePath, newRowStrings) {
  if (newRowStrings.length === 0) return;
  let content = fs.readFileSync(filePath, "utf8");
  content = content.replace(/;\s*$/, "");
  content += ",\n" + newRowStrings.join(",\n") + ";\n";
  fs.writeFileSync(filePath, content);
}

async function main() {
  const spotsPath = path.join(__dirname, "..", "supabase", "seed_real_spots.sql");
  const imagesPath = path.join(__dirname, "..", "supabase", "seed_real_spot_images.sql");
  const highlightsPath = path.join(__dirname, "..", "supabase", "seed_real_spot_highlights.sql");

  const existing = parseExisting(fs.readFileSync(spotsPath, "utf8"));
  const existingNames = new Set(existing.map((s) => s.name));
  const existingIds = existing.map((s) => s.id);

  let districts = PROVINCE_DISTRICTS[province];
  if (districtScope) {
    const requested = districtScope.split(",").map((s) => s.trim()).filter(Boolean);
    const unknown = requested.filter((d) => !districts.includes(d));
    if (unknown.length > 0) {
      console.error(`Unknown 구/군 of ${province}: ${unknown.join(", ")}. Known: ${districts.join(", ")}`);
      process.exit(1);
    }
    districts = requested;
  }
  const poolIndex = {};
  for (const type of ["명소", "맛집", "놀거리"]) {
    poolIndex[type] = nextPoolIndex(existingIds, region, type);
  }

  console.log(`${province}의 구/군 코드를 조회하는 중...`);
  const sigunguByName = await fetchSigunguCodes(areaCode);
  const missingCodes = districts.filter((d) => !sigunguByName.has(d));
  if (missingCodes.length > 0) {
    console.warn(`  (TourAPI에 코드가 없는 구/군: ${missingCodes.join(", ")} — 건너뜀)`);
  }

  const newSpotRows = [];
  const newImageRows = [];
  const newHighlightRows = [];
  let addedCount = 0;

  for (const district of districts) {
    const sigunguCode = sigunguByName.get(district);
    if (!sigunguCode) continue;

    for (const type of ["명소", "맛집", "놀거리"]) {
      const seenThisGroup = new Map();
      for (const contentTypeId of CONTENT_TYPES_BY_SPOT_TYPE[type]) {
        let items;
        try {
          items = await areaBasedList(areaCode, sigunguCode, contentTypeId);
        } catch (err) {
          console.error(`  !! search failed for ${district}/${type}: ${err.message}`);
          continue;
        }
        await sleep(400);
        for (const item of items) {
          if (!item.firstimage || seenThisGroup.has(item.contentid)) continue;
          seenThisGroup.set(item.contentid, { ...item, __contentTypeId: contentTypeId });
        }
      }

      const candidates = Array.from(seenThisGroup.values()).slice(0, MAX_NEW_PER_DISTRICT_TYPE);
      if (candidates.length === 0) continue;

      console.log(`${district} / ${type}: ${candidates.length}곳 후보`);
      for (const item of candidates) {
        const name = item.title.replace(/<[^>]+>/g, "").trim();
        if (existingNames.has(name)) {
          console.log(`  (이미 있음, 건너뜀) ${name}`);
          continue;
        }

        const overview = await fetchOverview(item.contentid, item.__contentTypeId);
        await sleep(300);
        const gallery = await fetchGalleryImages(item.contentid);
        await sleep(300);
        const highlights = await fetchHighlights(item.contentid, item.__contentTypeId);
        await sleep(300);

        poolIndex[type] += 1;
        const id = `real-${region}-${type}-${poolIndex[type]}`;
        const description = (overview || item.addr1 || `${region} ${district}의 ${type}`).slice(0, 300);
        const rating = (4 + (addedCount % 3) * 0.3).toFixed(1);

        newSpotRows.push(
          `  (${sqlStr(id)}, NULL, ${sqlStr(name)}, ${sqlStr(type)}, ${sqlStr(region)}, ${sqlStr(item.firstimage)}, ${sqlStr(description)}, ${rating}, 0, ${numOrNull(item.mapy)}, ${numOrNull(item.mapx)})`
        );
        gallery.forEach((url, idx) => {
          newImageRows.push(`  (${sqlStr(id)}, ${sqlStr(url)}, ${idx})`);
        });
        highlights.forEach((h) => {
          newHighlightRows.push(`  (${sqlStr(id)}, ${sqlStr(h.category)}, ${sqlStr(h.item)}, ${h.position})`);
        });

        existingNames.add(name);
        addedCount++;
        console.log(`  + ${name} (${district})`);
      }
    }
  }

  appendRows(spotsPath, newSpotRows);
  appendRows(imagesPath, newImageRows);
  appendRows(highlightsPath, newHighlightRows);

  console.log(`\n${region}에 새 장소 ${addedCount}곳 추가 (사진 ${newImageRows.length}장, 하이라이트 ${newHighlightRows.length}개)`);
}

main();
