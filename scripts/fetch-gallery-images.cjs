// Re-fetches just the gallery photos (spot_images) for the real spots that
// scripts/fetch-tour-api.cjs already collected. The last full run left
// supabase/seed_real_spot_images.sql empty (every detailImage2 call failed
// silently), but spots/highlights/reviews are already seeded and reviews.sql
// depends on the current spot ids — so this does NOT re-run the full
// collection (which could reshuffle ids). Instead it re-derives each spot's
// TourAPI contentId by re-searching its region+type and matching on name,
// then fetches just the gallery images.
//
// Usage:
//   TOUR_API_KEY=your-decoding-key node scripts/fetch-gallery-images.cjs
//   Then apply supabase/seed_real_spot_images.sql the same way as the other
//   seed files.

const fs = require("fs");
const path = require("path");
const https = require("https");

const SERVICE_KEY = process.env.TOUR_API_KEY;
if (!SERVICE_KEY) {
  console.error("Set TOUR_API_KEY first, e.g.:\n  TOUR_API_KEY=xxxx node scripts/fetch-gallery-images.cjs");
  process.exit(1);
}

const BASE = "https://apis.data.go.kr/B551011/KorService2";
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

// Logs the real error instead of swallowing it, so a systemic failure (bad
// key, wrong endpoint, quota) is visible instead of silently writing "no
// gallery images fetched" for everything.
async function fetchGalleryImages(contentId, label) {
  const url =
    `${BASE}/detailImage2?serviceKey=${SERVICE_KEY}&MobileOS=ETC&MobileApp=WhereWeGo` +
    `&_type=json&contentId=${contentId}&imageYN=Y&numOfRows=4`;
  try {
    const json = await get(url);
    const header = json?.response?.header;
    if (header && header.resultCode !== "0000") {
      console.warn(`    ${label}: TourAPI error ${header.resultCode} ${header.resultMsg}`);
      return [];
    }
    const item = json?.response?.body?.items?.item;
    const rows = item ? (Array.isArray(item) ? item : [item]) : [];
    return rows.map((r) => r.originimgurl).filter(Boolean);
  } catch (err) {
    console.warn(`    ${label}: gallery fetch failed - ${err.message.slice(0, 120)}`);
    return [];
  }
}

function sqlStr(v) {
  return `'${String(v).replace(/'/g, "''")}'`;
}

// Parses the `insert into spots (...) values (...)` rows written by
// fetch-tour-api.cjs's writeSeedFile — same field order, quoting with ''.
function parseSpots(sql) {
  const rowRe =
    /\(\s*'((?:[^']|'')*)'\s*,\s*(NULL|'(?:[^']|'')*')\s*,\s*'((?:[^']|'')*)'\s*,\s*'((?:[^']|'')*)'\s*,\s*'((?:[^']|'')*)'\s*,\s*'((?:[^']|'')*)'\s*,\s*'((?:[^']|'')*)'\s*,\s*([\d.]+)\s*,\s*(\d+)\s*,\s*(NULL|[\d.\-]+)\s*,\s*(NULL|[\d.\-]+)\s*\)/g;
  const unescape = (s) => s.replace(/''/g, "'");
  const spots = [];
  let m;
  while ((m = rowRe.exec(sql))) {
    spots.push({
      id: unescape(m[1]),
      name: unescape(m[3]),
      type: unescape(m[4]),
      region: unescape(m[5]),
    });
  }
  return spots;
}

// Spot names are the bare TourAPI title (fetch-tour-api.cjs doesn't append
// anything) but may still differ slightly in whitespace/punctuation from a
// fresh search, so match loosely rather than requiring exact equality.
function normalize(s) {
  return s.replace(/<[^>]+>/g, "").replace(/\s+/g, "").trim();
}

// Reads spot_images rows already written by a previous run, so a re-run
// (e.g. after hitting the daily TourAPI quota) doesn't burn calls re-fetching
// spots that already succeeded.
function parseExistingImages(sql) {
  const rowRe = /\(\s*'((?:[^']|'')*)'\s*,\s*'((?:[^']|'')*)'\s*,\s*(\d+)\s*\)/g;
  const unescape = (s) => s.replace(/''/g, "'");
  const bySpotId = new Map();
  let m;
  while ((m = rowRe.exec(sql))) {
    const spotId = unescape(m[1]);
    if (!bySpotId.has(spotId)) bySpotId.set(spotId, []);
    bySpotId.get(spotId)[Number(m[3])] = unescape(m[2]);
  }
  return bySpotId;
}

async function main() {
  const spotsSqlPath = path.join(__dirname, "..", "supabase", "seed_real_spots.sql");
  const spots = parseSpots(fs.readFileSync(spotsSqlPath, "utf8"));
  if (spots.length === 0) {
    console.error("No spots found in supabase/seed_real_spots.sql — run db:seed:real first.");
    process.exit(1);
  }

  const imagesOutPath = path.join(__dirname, "..", "supabase", "seed_real_spot_images.sql");
  const imagesBySpotId = fs.existsSync(imagesOutPath)
    ? parseExistingImages(fs.readFileSync(imagesOutPath, "utf8"))
    : new Map();
  console.log(
    `Found ${spots.length} existing spots, ${imagesBySpotId.size} already have gallery photos from a previous run.`
  );

  const groups = new Map(); // "region|type" -> spot[] (only spots still missing photos)
  for (const s of spots) {
    if (imagesBySpotId.has(s.id)) continue;
    const key = `${s.region}|${s.type}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(s);
  }

  const unmatched = [];
  let totalImages = 0;

  for (const [key, groupSpots] of groups) {
    const [region, type] = key.split("|");
    console.log(`Region ${region} / ${type}: ${groupSpots.length} spots still missing photos`);
    let candidates;
    try {
      candidates = await collectCandidates(region, type);
    } catch (err) {
      console.error(`  !! search failed for ${key}: ${err.message}`);
      unmatched.push(...groupSpots.map((s) => s.id));
      continue;
    }

    const byNormTitle = new Map();
    for (const c of candidates) {
      const norm = normalize(c.title);
      if (!byNormTitle.has(norm)) byNormTitle.set(norm, c);
    }

    for (const spot of groupSpots) {
      const normName = normalize(spot.name);
      let match = byNormTitle.get(normName);
      if (!match) {
        match = candidates.find(
          (c) => normalize(c.title).includes(normName) || normName.includes(normalize(c.title))
        );
      }
      if (!match) {
        unmatched.push(spot.id);
        continue;
      }
      const images = await fetchGalleryImages(match.contentid, spot.id);
      await sleep(150);
      if (images.length > 0) {
        imagesBySpotId.set(spot.id, images);
        totalImages += images.length;
      }
    }
  }

  const imageRows = [];
  for (const spot of spots) {
    const images = imagesBySpotId.get(spot.id);
    if (!images) continue;
    images.forEach((url, idx) => imageRows.push(`  (${sqlStr(spot.id)}, ${sqlStr(url)}, ${idx})`));
  }

  const sql = [
    "-- Generated by scripts/fetch-gallery-images.cjs from the 한국관광공사 TourAPI (public data).",
    "delete from spot_images;",
    "",
    imageRows.length > 0
      ? ["insert into spot_images (spot_id, url, position) values", imageRows.join(",\n") + ";"].join("\n")
      : "-- (no gallery images fetched)",
    "",
  ].join("\n");
  fs.writeFileSync(imagesOutPath, sql);

  console.log(
    `\nWrote ${totalImages} newly-fetched gallery photos this run; ${imagesBySpotId.size}/${spots.length} spots have photos in total.`
  );
  if (unmatched.length > 0) {
    console.log(`Could not match/fetch ${unmatched.length} spots: ${unmatched.slice(0, 20).join(", ")}${unmatched.length > 20 ? "..." : ""}`);
  }
}

main();
