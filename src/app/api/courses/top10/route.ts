import { NextResponse } from "next/server";
import { getTopTenCourses } from "@/lib/courses";
import type { Category, Concept, Region } from "@/types";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const category = searchParams.get("category") as Category | null;
  const concept = searchParams.get("concept") as Concept | null;
  const region = searchParams.get("region") as Region | null;

  const courses = await getTopTenCourses({
    category: category ?? undefined,
    concept: concept ?? undefined,
    region: region ?? undefined,
  });

  return NextResponse.json({ courses });
}
