import { NextResponse } from "next/server";
import { CATEGORIES } from "@/lib/categories";
import { categoryCounts } from "@/lib/opportunities";

export const dynamic = "force-dynamic";

export async function GET() {
  const counts = await categoryCounts();
  return NextResponse.json({
    categories: CATEGORIES.map((c) => ({
      ...c,
      count: counts.status === "ok" ? (counts.data[c.slug] ?? 0) : null,
    })),
    countsAvailable: counts.status === "ok",
  });
}
