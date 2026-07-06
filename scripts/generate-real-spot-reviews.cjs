// Regenerates spot-level reviews for the real spots pulled in by
// fetch-tour-api.cjs (their old reviews were cascade-deleted along with the
// placeholder spots they used to belong to).
const http = require("http");
const fs = require("fs");
const path = require("path");

const ANON =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZS1kZW1vIiwicm9sZSI6ImFub24iLCJleHAiOjE5ODM4MTI5OTZ9.CRXP1A7WOeoJeXxjNni43kdQwgnWNReilDMblYTn_I0";

function get(path) {
  return new Promise((resolve, reject) => {
    http.get(
      { hostname: "127.0.0.1", port: 54321, path, headers: { apikey: ANON, Authorization: `Bearer ${ANON}` } },
      (res) => {
        let data = "";
        res.on("data", (c) => (data += c));
        res.on("end", () => resolve(JSON.parse(data)));
      }
    ).on("error", reject);
  });
}

function sqlStr(v) {
  return `'${String(v).replace(/'/g, "''")}'`;
}
function sqlOrNull(v) {
  return v === null || v === undefined ? "NULL" : sqlStr(v);
}

const REVIEW_AUTHORS = ["여행자김", "떠나요민지", "제주바다", "코스매니아", "workation_j", "산책하는곰"];
const TEMPLATES = [
  (name, type) => `${name}, ${type === "맛집" ? "맛도 분위기도" : "생각보다"} 정말 좋았어요!`,
  (name) => `${name} 여기 꼭 들러보세요. 동선상 딱 좋은 위치예요.`,
];

async function main() {
  const spots = await get("/rest/v1/spots?select=id,name,type,rating,course_id&order=id.asc");
  if (!Array.isArray(spots) || spots.length === 0) {
    console.error("No spots found — did the real-spot import run?", spots);
    process.exit(1);
  }

  const rows = [];
  spots.forEach((spot, idx) => {
    TEMPLATES.forEach((template, i) => {
      const author = REVIEW_AUTHORS[(idx + i) % REVIEW_AUTHORS.length];
      const content = template(spot.name, spot.type);
      const rating = Math.max(3.5, Math.min(5, Number(spot.rating) - 0.1 + i * 0.2)).toFixed(1);
      rows.push(
        `  (${sqlOrNull(spot.course_id)}, ${sqlStr(author)}, ${rating}, ${sqlStr(content)}, ${sqlStr(spot.id)})`
      );
    });
  });

  const sql = [
    "-- Regenerated spot-level reviews for real TourAPI spots.",
    "delete from reviews where spot_id is not null;",
    "",
    "insert into reviews (course_id, author, rating, content, spot_id) values",
    rows.join(",\n") + ";",
    "",
  ].join("\n");

  const outPath = path.join(__dirname, "..", "supabase", "seed_real_spot_reviews.sql");
  fs.writeFileSync(outPath, sql);
  console.log(`Wrote ${rows.length} reviews to ${outPath}`);
}

main();
