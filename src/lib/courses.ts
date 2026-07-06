import { createClient } from "@/lib/supabase/server";
import type { Category, Concept, Course, Region, Review, Spot } from "@/types";

export interface CourseWithReviews extends Course {
  reviews: Review[];
}

export function mapReview(row: any): Review {
  return {
    id: row.id,
    courseId: row.course_id,
    spotId: row.spot_id,
    author: row.author,
    rating: Number(row.rating),
    content: row.content,
  };
}

export function mapCourse(row: any): Course {
  return {
    id: row.id,
    title: row.title,
    region: row.region,
    category: row.category,
    concept: row.concept,
    coverImage: row.cover_image,
    tags: row.tags ?? [],
    rating: Number(row.rating),
    likes: row.likes,
    description: row.description,
    trending: row.trending,
    reviewCount: row.review_count ?? 0,
    creatorName: row.creator_name,
    creatorHandle: row.creator_handle,
  };
}

export function mapSpot(row: any): Spot {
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

export interface RouteStop extends Spot {
  reviews: Review[];
}

export async function getTrendingCourses(): Promise<Course[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("courses")
    .select("*")
    .eq("trending", true)
    .order("rating", { ascending: false })
    .order("review_count", { ascending: false })
    .limit(5);

  if (error) throw error;
  return (data ?? []).map(mapCourse);
}

export async function getTrendingCoursesWithReviews(): Promise<CourseWithReviews[]> {
  const supabase = createClient();
  const courses = await getTrendingCourses();
  if (courses.length === 0) return [];

  const { data, error } = await supabase
    .from("reviews")
    .select("*")
    .in(
      "course_id",
      courses.map((c) => c.id)
    )
    .is("spot_id", null)
    .order("rating", { ascending: false });

  if (error) throw error;

  const reviewsByCourse = new Map<string, Review[]>();
  (data ?? []).forEach((row) => {
    const review = mapReview(row);
    const list = reviewsByCourse.get(review.courseId) ?? [];
    list.push(review);
    reviewsByCourse.set(review.courseId, list);
  });

  return courses.map((course) => ({
    ...course,
    reviews: (reviewsByCourse.get(course.id) ?? []).slice(0, 2),
  }));
}

export async function getCourseCount(filters: {
  concept?: Concept;
  category?: Category;
  region?: Region;
}): Promise<number> {
  const supabase = createClient();
  let query = supabase.from("courses").select("id", { count: "exact", head: true });

  if (filters.concept) query = query.eq("concept", filters.concept);
  if (filters.category) query = query.eq("category", filters.category);
  if (filters.region) query = query.eq("region", filters.region);

  const { count, error } = await query;
  if (error) throw error;
  return count ?? 0;
}

export interface ReviewWithCourse extends Review {
  courseTitle: string;
}

export async function getTopReviews(limit = 3): Promise<ReviewWithCourse[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("reviews")
    .select("*, courses(title)")
    .is("spot_id", null)
    .order("rating", { ascending: false })
    .limit(limit);

  if (error) throw error;
  return (data ?? []).map((row: any) => ({
    ...mapReview(row),
    courseTitle: row.courses?.title ?? "",
  }));
}

export async function getTopTenCourses(filters: {
  category?: Category;
  concept?: Concept;
  region?: Region;
}): Promise<Course[]> {
  const supabase = createClient();
  let query = supabase.from("courses").select("*");

  if (filters.category) query = query.eq("category", filters.category);
  if (filters.concept) query = query.eq("concept", filters.concept);
  if (filters.region) query = query.eq("region", filters.region);

  const { data, error } = await query.order("likes", { ascending: false }).limit(10);
  if (error) throw error;
  return (data ?? []).map(mapCourse);
}

export async function getCourseById(id: string): Promise<Course | undefined> {
  const supabase = createClient();
  const { data, error } = await supabase.from("courses").select("*").eq("id", id).maybeSingle();
  if (error) throw error;
  return data ? mapCourse(data) : undefined;
}

export async function searchCourses(query: string, limit = 20): Promise<Course[]> {
  const supabase = createClient();
  const term = query.trim();
  if (!term) return [];

  const { data, error } = await supabase
    .from("courses")
    .select("*")
    .or(`title.ilike.%${term}%,description.ilike.%${term}%`)
    .order("rating", { ascending: false })
    .limit(limit);

  if (error) throw error;
  return (data ?? []).map(mapCourse);
}

export async function searchSpots(query: string, limit = 24): Promise<Spot[]> {
  const supabase = createClient();
  const term = query.trim();
  if (!term) return [];

  const { data, error } = await supabase
    .from("spots")
    .select("*")
    .or(`name.ilike.%${term}%,description.ilike.%${term}%`)
    .order("rating", { ascending: false })
    .limit(limit);

  if (error) throw error;
  return (data ?? []).map(mapSpot);
}

export async function getRouteForCourse(courseId: string): Promise<RouteStop[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("spots")
    .select("*")
    .eq("course_id", courseId)
    .order("position", { ascending: true });

  if (error) throw error;
  const stops = (data ?? []).map(mapSpot);
  if (stops.length === 0) return [];

  const { data: reviewRows, error: reviewError } = await supabase
    .from("reviews")
    .select("*")
    .in(
      "spot_id",
      stops.map((s) => s.id)
    )
    .order("rating", { ascending: false });

  if (reviewError) throw reviewError;

  const reviewsBySpot = new Map<string, Review[]>();
  (reviewRows ?? []).forEach((row) => {
    const review = mapReview(row);
    if (!review.spotId) return;
    const list = reviewsBySpot.get(review.spotId) ?? [];
    list.push(review);
    reviewsBySpot.set(review.spotId, list);
  });

  return stops.map((stop) => ({
    ...stop,
    reviews: reviewsBySpot.get(stop.id) ?? [],
  }));
}

export async function getMyLikedCourseIds(courseIds: string[]): Promise<Set<string>> {
  if (courseIds.length === 0) return new Set();
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return new Set();

  const { data, error } = await supabase
    .from("course_likes")
    .select("course_id")
    .eq("user_id", user.id)
    .in("course_id", courseIds);

  if (error) throw error;
  return new Set((data ?? []).map((row) => row.course_id as string));
}

export interface CreatorCourseStats {
  courseCount: number;
  totalLikes: number;
}

export async function getCourseCreatorStats(creatorName: string): Promise<CreatorCourseStats> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("courses")
    .select("likes")
    .eq("creator_name", creatorName);

  if (error) throw error;
  const rows = data ?? [];
  return {
    courseCount: rows.length,
    totalLikes: rows.reduce((sum, row) => sum + (row.likes ?? 0), 0),
  };
}
