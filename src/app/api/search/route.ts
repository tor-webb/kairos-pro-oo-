import { NextRequest, NextResponse } from "next/server";
import { searchOpportunities } from "@/lib/opportunities";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const result = await searchOpportunities({
    q: sp.get("q") ?? undefined,
    category: sp.get("category") ?? undefined,
    country: sp.get("country") ?? undefined,
    remote: sp.get("remote") === "1",
    limit: Number(sp.get("limit") ?? 20),
    offset: Number(sp.get("offset") ?? 0),
  });
  return NextResponse.json(result, { status: result.status === "ok" ? 200 : 503 });
}
