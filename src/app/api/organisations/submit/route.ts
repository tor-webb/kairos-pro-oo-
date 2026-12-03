import { NextRequest, NextResponse } from "next/server";
import { getPool } from "@/lib/db";
import { rateLimited } from "@/lib/ratelimit";

const TYPES = ["university", "employer", "ngo", "international_organisation", "government", "programme_provider"];
const KINDS = ["submit_opportunity", "partnership"];
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(req: NextRequest) {
  if (rateLimited(req, "org", 3)) return NextResponse.json({ error: "Too many submissions. Try again later." }, { status: 429 });
  const b = await req.json().catch(() => null);
  if (!b || typeof b !== "object") return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  if (b.website) return NextResponse.json({ ok: true }, { status: 201 }); // honeypot: silently drop bots

  const name = String(b.name ?? "").trim().slice(0, 200);
  const email = String(b.email ?? "").trim().slice(0, 200);
  const type = String(b.type ?? "");
  const kind = String(b.kind ?? "");
  const message = String(b.message ?? "").trim().slice(0, 4000);
  const url = String(b.opportunityUrl ?? "").trim().slice(0, 500);
  if (!name || !EMAIL.test(email) || !TYPES.includes(type) || !KINDS.includes(kind) || message.length < 10) {
    return NextResponse.json({ error: "Please complete all required fields." }, { status: 400 });
  }
  if (url && !/^https?:\/\//i.test(url)) return NextResponse.json({ error: "Link must start with http(s)://" }, { status: 400 });

  const pool = getPool();
  if (!pool) return NextResponse.json({ error: "Submissions are temporarily unavailable." }, { status: 503 });
  const client = await pool.connect();
  try {
    await client.query("begin");
    const org = await client.query(
      "insert into organisations (name, type, contact_email) values ($1,$2,$3) returning id",
      [name, type, email],
    );
    await client.query("insert into organisation_submissions (organisation_id, payload) values ($1,$2)", [
      org.rows[0].id,
      { kind, message, opportunityUrl: url || null },
    ]);
    await client.query("commit");
    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (e) {
    await client.query("rollback").catch(() => {});
    console.error("submission failed", e);
    return NextResponse.json({ error: "Could not save your submission." }, { status: 503 });
  } finally {
    client.release();
  }
}
