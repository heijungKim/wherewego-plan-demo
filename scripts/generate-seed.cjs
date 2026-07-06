// Generates supabase/seed.sql from the same course/spot data used by src/lib/mock-data.ts
const fs = require("fs");
const path = require("path");

function img(seed) {
  return `https://images.unsplash.com/${seed}?auto=format&fit=crop&w=800&q=80`;
}

const COURSES = [
  { id: "c1", title: "제주 오름 힐링 코스", region: "제주", category: "자연", concept: "혼자", coverImage: img("photo-1546874177-9e664107314e"), tags: ["오름", "노을", "산책"], rating: 4.8, likes: 1240, description: "제주 오름을 따라 걷는 조용한 힐링 코스", trending: true },
  { id: "c2", title: "부산 야경 데이트 코스", region: "부산", category: "도심", concept: "커플", coverImage: img("photo-1517154421773-0529f29ea451"), tags: ["야경", "바다", "데이트"], rating: 4.9, likes: 2130, description: "광안리부터 해운대까지 이어지는 부산 야경 데이트 코스", trending: true },
  { id: "c3", title: "경주 역사 문화 탐방", region: "경주", category: "문화", concept: "가족", coverImage: img("photo-1541518763669-27fef04b14ea"), tags: ["역사", "유적", "가족여행"], rating: 4.6, likes: 860, description: "천년 고도 경주의 유적지를 둘러보는 문화 코스", trending: true },
  { id: "c4", title: "강릉 서핑 액티비티", region: "강릉", category: "액티비티", concept: "친구", coverImage: img("photo-1502680390469-be75c86b636f"), tags: ["서핑", "바다", "액티비티"], rating: 4.7, likes: 990, description: "친구들과 함께 즐기는 강릉 서핑 & 해변 액티비티" },
  { id: "c5", title: "여수 밤바다 휴양 코스", region: "여수", category: "휴양", concept: "커플", coverImage: img("photo-1500534623283-312aade485b7"), tags: ["밤바다", "케이블카", "휴양"], rating: 4.8, likes: 1560, description: "낭만적인 여수 밤바다를 즐기는 휴양 코스", trending: true },
  { id: "c6", title: "전주 한옥마을 맛기행", region: "전주", category: "문화", concept: "가족", coverImage: img("photo-1548115184-bc6544d06a58"), tags: ["한옥", "먹거리", "전통"], rating: 4.5, likes: 720, description: "전주 한옥마을을 걸으며 즐기는 전통 맛기행" },
  { id: "c7", title: "속초 설악산 트레킹", region: "속초", category: "자연", concept: "친구", coverImage: img("photo-1441974231531-c6227db76b6e"), tags: ["등산", "설악산", "트레킹"], rating: 4.7, likes: 880, description: "설악산 국립공원을 따라 걷는 트레킹 코스" },
  { id: "c8", title: "서울 도심 반려동물 산책", region: "서울", category: "도심", concept: "반려동물", coverImage: img("photo-1521747116042-5a810fda9664"), tags: ["반려동물", "공원", "산책"], rating: 4.4, likes: 640, description: "반려견과 함께 걷는 서울 도심 산책 코스" },
  { id: "c9", title: "제주 혼자 떠나는 카페 투어", region: "제주", category: "휴양", concept: "혼자", coverImage: img("photo-1447933601403-0c6688de566e"), tags: ["카페", "감성", "혼행"], rating: 4.6, likes: 1020, description: "제주 감성 카페를 둘러보는 혼자만의 여행" },
  { id: "c10", title: "부산 가족 물놀이 코스", region: "부산", category: "액티비티", concept: "가족", coverImage: img("photo-1507525428034-b723cf961d3e"), tags: ["해변", "물놀이", "가족"], rating: 4.5, likes: 730, description: "아이와 함께 즐기는 부산 해변 물놀이 코스" },
  { id: "c11", title: "경주 커플 벚꽃길 드라이브", region: "경주", category: "자연", concept: "커플", coverImage: img("photo-1522383225653-ed111181a951"), tags: ["벚꽃", "드라이브", "봄"], rating: 4.7, likes: 1340, description: "보문호를 따라 달리는 경주 벚꽃 드라이브 코스", trending: true },
  { id: "c12", title: "강릉 커피거리 감성 여행", region: "강릉", category: "휴양", concept: "혼자", coverImage: img("photo-1495474472287-4d71bcdd2085"), tags: ["커피", "바다뷰", "감성"], rating: 4.6, likes: 980, description: "강릉 안목해변 커피거리를 즐기는 감성 여행" },
  { id: "c13", title: "여수 친구들과 케이블카 투어", region: "여수", category: "액티비티", concept: "친구", coverImage: img("photo-1519046904884-53103b34b206"), tags: ["케이블카", "전망", "친구"], rating: 4.5, likes: 690, description: "여수 해상 케이블카로 즐기는 친구들과의 여행" },
  { id: "c14", title: "전주 반려동물 동반 여행", region: "전주", category: "휴양", concept: "반려동물", coverImage: img("photo-1548767797-d8c844163c4c"), tags: ["반려동물", "카페", "산책"], rating: 4.3, likes: 410, description: "반려동물과 함께하는 전주 여행 코스" },
  { id: "c15", title: "속초 가족 해변 나들이", region: "속초", category: "휴양", concept: "가족", coverImage: img("photo-1519821172141-b5d8342e0637"), tags: ["해변", "가족", "나들이"], rating: 4.6, likes: 810, description: "속초 해변을 즐기는 가족 나들이 코스" },
  { id: "c16", title: "서울 문화 예술 탐방", region: "서울", category: "문화", concept: "혼자", coverImage: img("photo-1538485399081-7191377e8241"), tags: ["미술관", "전시", "문화"], rating: 4.7, likes: 1150, description: "서울의 미술관과 전시 공간을 둘러보는 문화 탐방", trending: true },
  { id: "c17", title: "제주 친구들과 액티비티 투어", region: "제주", category: "액티비티", concept: "친구", coverImage: img("photo-1544644181-1484b3fdfc62"), tags: ["액티비티", "짚라인", "친구"], rating: 4.8, likes: 1420, description: "제주에서 즐기는 짜릿한 액티비티 친구 여행", trending: true },
  { id: "c18", title: "부산 커플 온천 힐링", region: "부산", category: "휴양", concept: "커플", coverImage: img("photo-1571003123894-1f0594d2b5d9"), tags: ["온천", "힐링", "커플"], rating: 4.5, likes: 760, description: "온천에서 몸과 마음을 힐링하는 부산 커플 코스" },
  { id: "c19", title: "경주 도심 야시장 투어", region: "경주", category: "도심", concept: "친구", coverImage: img("photo-1533777857889-4be7c70b33f7"), tags: ["야시장", "먹거리", "야경"], rating: 4.4, likes: 600, description: "경주 황리단길 야시장을 즐기는 코스" },
  { id: "c20", title: "강릉 가족 자연 캠핑", region: "강릉", category: "자연", concept: "가족", coverImage: img("photo-1504280390367-361c6d9f38f4"), tags: ["캠핑", "자연", "가족"], rating: 4.6, likes: 880, description: "강릉 자연 속에서 즐기는 가족 캠핑 코스" },
  { id: "c21", title: "여수 혼자 걷는 바다 산책", region: "여수", category: "자연", concept: "혼자", coverImage: img("photo-1473116763249-2faaef81ccda"), tags: ["바다", "산책", "혼행"], rating: 4.5, likes: 540, description: "여수 해안도로를 따라 걷는 나 홀로 여행" },
  { id: "c22", title: "전주 도심 맛집 탐방", region: "전주", category: "도심", concept: "친구", coverImage: img("photo-1414235077428-338989a2e8c0"), tags: ["맛집", "탐방", "친구"], rating: 4.7, likes: 1010, description: "전주 도심의 숨은 맛집을 찾아가는 코스" },
  { id: "c23", title: "속초 반려동물과 설악 산책", region: "속초", category: "자연", concept: "반려동물", coverImage: img("photo-1601758228041-f3b2795255f1"), tags: ["반려동물", "설악산", "산책"], rating: 4.4, likes: 470, description: "반려견과 함께하는 속초 자연 산책 코스" },
  { id: "c24", title: "서울 커플 한강 피크닉", region: "서울", category: "자연", concept: "커플", coverImage: img("photo-1530103862676-de8c9debad1d"), tags: ["한강", "피크닉", "데이트"], rating: 4.6, likes: 1290, description: "한강공원에서 즐기는 로맨틱 피크닉 코스", trending: true },
];

const SPOT_TYPES = ["명소", "맛집", "놀거리"];
const spotNamesByType = {
  명소: ["전망대", "해안 산책로", "역사 유적지", "테마 공원", "포토존"],
  맛집: ["로컬 맛집", "향토 음식점", "감성 카페", "바다뷰 레스토랑", "노포 식당"],
  놀거리: ["체험 프로그램", "액티비티 센터", "야시장", "테마 거리", "전망 케이블카"],
};

function sqlStr(v) {
  return `'${String(v).replace(/'/g, "''")}'`;
}
function sqlArr(arr) {
  return `ARRAY[${arr.map(sqlStr).join(",")}]::text[]`;
}

let out = [];
out.push("-- Generated from scripts/generate-seed.cjs. Do not edit by hand.");
out.push("truncate table spots, courses restart identity cascade;");
out.push("");

const CREATORS = [
  { name: "코스매니아", handle: "course_mania" },
  { name: "여행자김", handle: "travelerkim" },
  { name: "떠나요민지", handle: "minji_go" },
  { name: "제주바다", handle: "jeju_sea" },
  { name: "workation_j", handle: "workation_j" },
  { name: "산책하는곰", handle: "walkingbear" },
];

out.push(
  "insert into courses (id, title, region, category, concept, cover_image, tags, rating, likes, description, trending, review_count, creator_name, creator_handle) values"
);
out.push(
  COURSES.map((c, i) => {
    const reviewCount = Math.round(c.likes / 3.2);
    const creator = CREATORS[i % CREATORS.length];
    return `  (${sqlStr(c.id)}, ${sqlStr(c.title)}, ${sqlStr(c.region)}, ${sqlStr(c.category)}, ${sqlStr(c.concept)}, ${sqlStr(c.coverImage)}, ${sqlArr(c.tags)}, ${c.rating}, ${c.likes}, ${sqlStr(c.description)}, ${!!c.trending}, ${reviewCount}, ${sqlStr(creator.name)}, ${sqlStr(creator.handle)})`;
  }).join(",\n") + ";"
);
out.push("");

const REVIEW_AUTHORS = ["여행자김", "떠나요민지", "제주바다", "코스매니아", "workation_j", "산책하는곰"];
const REVIEW_TEMPLATES = [
  (c) => `${c.region} 여행 중에 들렀는데 ${c.tags[0] ?? "분위기"} 덕분에 정말 좋았어요. 다음에 또 가고 싶어요!`,
  (c) => `${c.title}, 기대 이상이었습니다. 사진보다 실제로 보니 훨씬 예뻐요.`,
  (c) => `커플 여행으로 다녀왔는데 동선도 편하고 힐링됐어요. 강추합니다.`,
];
const SPOT_REVIEW_TEMPLATES = [
  (name, type) => `${name}, ${type === "맛집" ? "맛도 분위기도" : "생각보다"} 정말 좋았어요!`,
  (name) => `${name} 여기 꼭 들러보세요. 동선상 딱 좋은 위치예요.`,
];

const spotRows = [];
const spotReviewRows = [];
COURSES.forEach((course) => {
  let position = 0;
  SPOT_TYPES.forEach((type, typeIdx) => {
    for (let i = 0; i < 2; i++) {
      position += 1;
      const spotId = `${course.id}-${type}-${i}`;
      const nameOptions = spotNamesByType[type];
      const name = `${course.region} ${nameOptions[(typeIdx + i) % nameOptions.length]}`;
      const image = img(
        type === "명소"
          ? "photo-1493246507139-91e8fad9978e"
          : type === "맛집"
            ? "photo-1414235077428-338989a2e8c0"
            : "photo-1533777857889-4be7c70b33f7"
      );
      const description = `${course.title} 코스에서 만나는 ${type === "명소" ? "대표 명소" : type === "맛집" ? "인기 맛집" : "즐길거리"}`;
      const rating = (4 + ((i + typeIdx) % 3) * 0.3).toFixed(1);
      spotRows.push(
        `  (${sqlStr(spotId)}, ${sqlStr(course.id)}, ${sqlStr(name)}, ${sqlStr(type)}, ${sqlStr(course.region)}, ${sqlStr(image)}, ${sqlStr(description)}, ${rating}, ${position})`
      );

      SPOT_REVIEW_TEMPLATES.forEach((template, reviewIdx) => {
        const author = REVIEW_AUTHORS[(spotId.length + position + reviewIdx) % REVIEW_AUTHORS.length];
        const content = template(name, type);
        const reviewRating = Math.max(3.5, Math.min(5, Number(rating) - 0.1 + reviewIdx * 0.2)).toFixed(1);
        spotReviewRows.push(
          `  (${sqlStr(course.id)}, ${sqlStr(author)}, ${reviewRating}, ${sqlStr(content)}, ${sqlStr(spotId)})`
        );
      });
    }
  });
});

out.push("insert into spots (id, course_id, name, type, region, image, description, rating, position) values");
out.push(spotRows.join(",\n") + ";");
out.push("");

const courseReviewRows = [];
COURSES.forEach((course) => {
  REVIEW_TEMPLATES.forEach((template, i) => {
    const author = REVIEW_AUTHORS[(course.id.charCodeAt(1) + i) % REVIEW_AUTHORS.length];
    const content = template(course);
    const rating = Math.max(3.5, Math.min(5, course.rating - 0.2 + i * 0.2)).toFixed(1);
    courseReviewRows.push(`  (${sqlStr(course.id)}, ${sqlStr(author)}, ${rating}, ${sqlStr(content)}, NULL)`);
  });
});

out.push("insert into reviews (course_id, author, rating, content, spot_id) values");
out.push([...courseReviewRows, ...spotReviewRows].join(",\n") + ";");
out.push("");

fs.writeFileSync(path.join(__dirname, "..", "supabase", "seed.sql"), out.join("\n"));
console.log("Wrote supabase/seed.sql");
