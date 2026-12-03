import { NextResponse } from "next/server";
import { featuredOpportunities } from "@/lib/opportunities";

export const dynamic = "force-dynamic";

export async function GET() {
  const result = await featuredOpportunities(6);
  return NextResponse.json(result, { status: result.status === "ok" ? 200 : 503 });
}
