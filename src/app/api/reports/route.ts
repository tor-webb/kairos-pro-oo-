import { NextRequest, NextResponse } from "next/server";
import { getPool } from "@/lib/db";
import { rateLimited } from "@/lib/ratelimit";

const REASONS = ["scam", "expired", "incorrect", "duplicate", "other"];

export async function POST(req: NextRequest) {
  if (rateLimited(req, "report")) return NextResponse.json({ error: "Too many reports. Try again later." }, { status: 429 });
  const body = await req.json().catch(() => null);
  const id = typeof body?.opportunityId === "string" ? body.opportunityId : "";
  const reason = typeof body?.reason === "string" ? body.reason : "";
  const details = typeof body?.details === "string" ? body.details.slice(0, 2000) : null;
  if (!/^[0-9a-f-]{36}$/i.test(id) || !REASONS.includes(reason)) {
    return NextResponse.json({ error: "Invalid report." }, { status: 400 });
  }
  const pool = getPool();
  if (!pool) return NextResponse.json({ error: "Reporting is temporarily unavailable." }, { status: 503 });
  try {
    const r = await pool.query(
      `insert into reports (opportunity_id, reason, details)
       select id, $2, $3 from opportunities where id = $1 and publication = 'published' returning id`,
      [id, reason, details],
    );
    if (!r.rowCount) return NextResponse.json({ error: "Opportunity not found." }, { status: 404 });
    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (e) {
    console.error("report failed", e);
    return NextResponse.json({ error: "Could not save the report." }, { status: 503 });
  }
}
