export type Category = "자연" | "도심" | "문화" | "액티비티" | "휴양";

export type Concept = "혼자" | "커플" | "가족" | "친구" | "반려동물";

export type Region =
  | "서울"
  | "부산"
  | "제주"
  | "강릉"
  | "여수"
  | "경주"
  | "전주"
  | "속초"
  | "인천"
  | "대구"
  | "대전"
  | "광주"
  | "울산"
  | "춘천"
  | "안동"
  | "통영"
  | "세종"
  | "수원"
  | "청주"
  | "천안"
  | "경기도";

export type SpotType = "명소" | "맛집" | "놀거리";

export type Gender = "남성" | "여성" | "선택안함";

export interface Profile {
  id: string;
  name: string;
  birthDate: string;
  gender: Gender;
  phone: string;
}

export interface Course {
  id: string;
  title: string;
  region: Region;
  category: Category;
  concept: Concept;
  coverImage: string;
  tags: string[];
  rating: number;
  likes: number;
  description: string;
  trending?: boolean;
  reviewCount: number;
  creatorName: string;
  creatorHandle: string;
}

export interface Review {
  id: string;
  courseId: string;
  spotId: string | null;
  author: string;
  rating: number;
  content: string;
}

export interface Spot {
  id: string;
  courseId: string | null;
  name: string;
  type: SpotType;
  region: Region;
  image: string;
  description: string;
  rating: number;
  position: number;
  latitude: number | null;
  longitude: number | null;
}
