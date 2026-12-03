"use server";

import { createHash } from "crypto";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getPool } from "@/lib/db";
import { audit } from "@/lib/audit";
import { rateLimitedIp } from "@/lib/ratelimit";
import { endSession, passwordMatches, requireAdmin, startSession } from "@/lib/admin-auth";
import { isCountryCode } from "@/lib/geo";

const db = () => {
  const p = getPool();
  if (!p) throw new Error("Database is not configured.");
  return p;
};
const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const opt = (f: FormData, k: string) => str(f, k) || null;

/* ---------- session ---------- */
export async function login(formData: FormData) {
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (rateLimitedIp(ip, "admin-login", 5, 15 * 60_000)) redirect("/admin/login?error=rate");
  if (!passwordMatches(str(formData, "password"))) redirect("/admin/login?error=1");
  await startSession();
  redirect("/admin");
}

export async function logout() {
  await endSession();
  redirect("/admin/login");
}

/* ---------- opportunities ---------- */
const PUBLICATION = ["draft", "pending_review", "published", "suspended", "archived", "rejected"];

export async function setPublication(formData: FormData) {
  await requireAdmin();
  const id = str(formData, "id");
  const to = str(formData, "to");
  if (!PUBLICATION.includes(to) || !/^[0-9a-f-]{36}$/i.test(id)) throw new Error("Invalid request");
  const client = await db().connect();
  try {
    await client.query("begin");
    const before = await client.query("select publication from opportunities where id=$1 for update", [id]);
    if (!before.rowCount) throw new Error("Not found");
    await client.query("update opportunities set publication=$2 where id=$1", [id, to]);
    await audit(client, `opportunity.${to}`, "opportunity", id, { from: before.rows[0].publication, to });
    await client.query("commit");
  } catch (e) {
    await client.query("rollback").catch(() => {});
    throw e;
  } finally {
    client.release();
  }
  revalidatePath("/admin/opportunities");
  revalidatePath("/admin");
}

const FUNDING = ["fully_funded", "partially_funded", "paid", "unpaid", "grant", "benefit", "refund", "none", "unknown"];
const VERIF = ["official_source_verified", "partner_verified", "independently_reviewed", "unverified", "flagged_for_review"];
const STATES = ["open", "closed", "expired", "upcoming", "unknown"];

export async function saveOpportunity(formData: FormData) {
  await requireAdmin();
  const id = str(formData, "id"); // empty => create
  const title = str(formData, "title");
  const sourceUrl = str(formData, "source_url");
  const appUrl = opt(formData, "application_url");
  if (!title) redirect(`/admin/opportunities/${id || "new"}?error=title`);
  if (!/^https?:\/\//i.test(sourceUrl) || (appUrl && !/^https?:\/\//i.test(appUrl))) {
    redirect(`/admin/opportunities/${id || "new"}?error=url`);
  }
  const country = opt(formData, "country_code");
  if (country && !isCountryCode(country)) redirect(`/admin/opportunities/${id || "new"}?error=country`);
  const funding = FUNDING.includes(str(formData, "funding_type")) ? str(formData, "funding_type") : "unknown";
  const verification = VERIF.includes(str(formData, "verification")) ? str(formData, "verification") : "unverified";
  const state = STATES.includes(str(formData, "state")) ? str(formData, "state") : "unknown";
  const amount = opt(formData, "funding_amount");
  const currency = opt(formData, "currency")?.toUpperCase() ?? null;
  if ((amount && isNaN(Number(amount))) || (currency && !/^[A-Z]{3}$/.test(currency))) {
    redirect(`/admin/opportunities/${id || "new"}?error=funding`);
  }
  const deadline = opt(formData, "deadline");
  const providerName = opt(formData, "provider");
  const categories = formData.getAll("categories").map(String);

  const hash = createHash("sha256")
    .update([title.toLowerCase(), (providerName ?? "").toLowerCase(), sourceUrl].join("|"))
    .digest("hex");

  const client = await db().connect();
  let savedId = id;
  try {
    await client.query("begin");
    const dup = await client.query("select id from opportunities where content_hash=$1 and id <> coalesce(nullif($2,'')::uuid, '00000000-0000-0000-0000-000000000000')", [hash, id]);
    if (dup.rowCount) {
      await client.query("rollback");
      redirect(`/admin/opportunities/${id || "new"}?error=duplicate`);
    }
    let providerId: string | null = null;
    if (providerName) {
      const ex = await client.query("select id from providers where lower(name)=lower($1) limit 1", [providerName]);
      providerId = ex.rows[0]?.id ?? (await client.query("insert into providers (name, country_code) values ($1,$2) returning id", [providerName, country])).rows[0].id;
    }
    const v = [
      title, opt(formData, "description"), providerId, country, formData.get("is_remote") === "on",
      opt(formData, "eligibility"), opt(formData, "qualification_level"), opt(formData, "experience_level"),
      funding, amount, currency, deadline, appUrl, sourceUrl, verification, state,
      str(formData, "original_language") || "en", hash,
    ];
    if (id) {
      await client.query(
        `update opportunities set title=$2, description=$3, provider_id=$4, country_code=$5, is_remote=$6, eligibility=$7,
           qualification_level=$8, experience_level=$9, funding_type=$10, funding_amount=$11, currency=$12, deadline=$13,
           application_url=$14, source_url=$15, verification=$16, state=$17, original_language=$18, content_hash=$19,
           last_checked_at=now() where id=$1`,
        [id, ...v],
      );
    } else {
      const r = await client.query(
        `insert into opportunities (title, description, provider_id, country_code, is_remote, eligibility, qualification_level,
           experience_level, funding_type, funding_amount, currency, deadline, application_url, source_url, verification, state,
           original_language, content_hash, publication, last_checked_at)
         values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,'draft',now()) returning id`,
        v,
      );
      savedId = r.rows[0].id;
    }
    await client.query("delete from opportunity_categories where opportunity_id=$1", [savedId]);
    if (categories.length) {
      await client.query(
        `insert into opportunity_categories select $1, id from categories where slug = any($2::text[])`,
        [savedId, categories],
      );
    }
    await audit(client, id ? "opportunity.edit" : "opportunity.create", "opportunity", savedId, { title, verification, state });
    await client.query("commit");
  } catch (e) {
    await client.query("rollback").catch(() => {});
    throw e;
  } finally {
    client.release();
  }
  revalidatePath("/admin/opportunities");
  redirect(`/admin/opportunities/${savedId}?saved=1`);
}

/* ---------- sources ---------- */
export async function createSource(formData: FormData) {
  await requireAdmin();
  const name = str(formData, "name");
  const url = str(formData, "base_url");
  const kind = str(formData, "kind");
  if (!name || !/^https?:\/\//i.test(url) || !["website", "api", "rss", "partner"].includes(kind)) redirect("/admin/sources?error=1");
  const c = db();
  const r = await c.query("insert into sources (name, base_url, kind) values ($1,$2,$3) returning id", [name, url, kind]);
  await audit(c, "source.create", "source", r.rows[0].id, { name, url, kind });
  revalidatePath("/admin/sources");
}

export async function updateSource(formData: FormData) {
  await requireAdmin();
  const id = str(formData, "id");
  if (!/^[0-9a-f-]{36}$/i.test(id)) throw new Error("Invalid request");
  const termsReviewed = formData.get("terms_reviewed") === "on";
  const wantActive = formData.get("is_active") === "on";
  // A source may only be activated after its terms / robots / licence were reviewed.
  const active = wantActive && termsReviewed;
  const c = db();
  await c.query("update sources set terms_reviewed=$2, is_active=$3 where id=$1", [id, termsReviewed, active]);
  await audit(c, "source.update", "source", id, { termsReviewed, active });
  revalidatePath("/admin/sources");
  if (wantActive && !termsReviewed) redirect("/admin/sources?error=terms");
}

/* ---------- reports & submissions ---------- */
export async function resolveReport(formData: FormData) {
  await requireAdmin();
  const id = str(formData, "id");
  const status = str(formData, "status");
  if (!/^[0-9a-f-]{36}$/i.test(id) || !["resolved", "dismissed"].includes(status)) throw new Error("Invalid request");
  const client = await db().connect();
  try {
    await client.query("begin");
    const r = await client.query("update reports set status=$2 where id=$1 returning opportunity_id", [id, status]);
    // "flag" action: also mark the listing for review
    if (formData.get("flag") === "1" && r.rows[0]) {
      await client.query("update opportunities set verification='flagged_for_review' where id=$1", [r.rows[0].opportunity_id]);
    }
    await audit(client, `report.${status}`, "report", id, { flagged: formData.get("flag") === "1" });
    await client.query("commit");
  } catch (e) {
    await client.query("rollback").catch(() => {});
    throw e;
  } finally {
    client.release();
  }
  revalidatePath("/admin/reports");
  revalidatePath("/admin");
}

export async function setSubmissionStatus(formData: FormData) {
  await requireAdmin();
  const id = str(formData, "id");
  const status = str(formData, "status");
  if (!/^[0-9a-f-]{36}$/i.test(id) || !["accepted", "declined", "pending"].includes(status)) throw new Error("Invalid request");
  const c = db();
  await c.query("update organisation_submissions set status=$2 where id=$1", [id, status]);
  await audit(c, `submission.${status}`, "submission", id);
  revalidatePath("/admin/submissions");
  revalidatePath("/admin");
}
