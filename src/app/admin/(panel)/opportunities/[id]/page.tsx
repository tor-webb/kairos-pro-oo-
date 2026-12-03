import Link from "next/link";
import { notFound } from "next/navigation";
import { getPool } from "@/lib/db";
import { CATEGORIES } from "@/lib/categories";
import { saveOpportunity } from "../../../actions";

const ERRORS: Record<string, string> = {
  title: "Title is required.",
  url: "Source URL (and application URL, if given) must start with http:// or https://.",
  country: "Country must be a valid ISO 2-letter code.",
  funding: "Funding amount must be a number and currency a 3-letter code.",
  duplicate: "A listing with the same title, provider and source already exists.",
};

const FUNDING = ["unknown", "fully_funded", "partially_funded", "paid", "unpaid", "grant", "benefit", "refund", "none"];
const VERIF = ["unverified", "official_source_verified", "partner_verified", "independently_reviewed", "flagged_for_review"];
const STATES = ["unknown", "open", "upcoming", "closed", "expired"];

export default async function EditOpportunity({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string; saved?: string }>;
}) {
  const { id } = await params;
  const { error, saved } = await searchParams;
  const isNew = id === "new";
  const pool = getPool();
  if (!pool) return <p>Database is not configured.</p>;
  let o: Record<string, any> = {}; // eslint-disable-line @typescript-eslint/no-explicit-any
  let cats: string[] = [];
  if (!isNew) {
    if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
    const r = await pool.query(
      `select o.*, p.name as provider from opportunities o left join providers p on p.id=o.provider_id where o.id=$1`,
      [id],
    );
    if (!r.rowCount) notFound();
    o = r.rows[0];
    cats = (await pool.query("select c.slug from opportunity_categories oc join categories c on c.id=oc.category_id where oc.opportunity_id=$1", [id])).rows.map((x) => x.slug);
  }
  const f = "mt-1 block w-full rounded-lg border border-navy/20 bg-white p-2.5";
  const day = o.deadline ? new Date(o.deadline).toISOString().slice(0, 10) : "";

  return (
    <>
      <Link href="/admin/opportunities" className="text-sm text-teal-dark hover:underline">← All opportunities</Link>
      <h1 className="font-display mt-2 text-3xl">{isNew ? "New opportunity" : "Edit opportunity"}</h1>
      {saved && <p role="status" className="mt-3 rounded-lg bg-teal/10 px-3 py-2 text-sm text-teal-dark">Saved.</p>}
      {error && <p role="alert" className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">{ERRORS[error] ?? "Could not save."}</p>}
      {!isNew && <p className="mt-2 text-sm text-navy/60">Status: {o.publication}. Change status from the list view. {o.publication === "published" && <Link href={`/opportunities/${id}`} className="underline">View public page</Link>}</p>}

      <form action={saveOpportunity} className="mt-6 grid gap-4 sm:grid-cols-2">
        <input type="hidden" name="id" value={isNew ? "" : id} />
        <label className="text-sm font-medium sm:col-span-2">Title *<input name="title" required defaultValue={o.title} className={f} /></label>
        <label className="text-sm font-medium">Provider<input name="provider" defaultValue={o.provider ?? ""} className={f} /></label>
        <label className="text-sm font-medium">Country (ISO code, e.g. KE)<input name="country_code" maxLength={2} defaultValue={o.country_code ?? ""} className={f} /></label>
        <label className="flex items-center gap-2 text-sm font-medium"><input type="checkbox" name="is_remote" defaultChecked={o.is_remote} /> Remote</label>
        <label className="text-sm font-medium">Original language<input name="original_language" defaultValue={o.original_language ?? "en"} className={f} /></label>
        <label className="text-sm font-medium sm:col-span-2">Description<textarea name="description" rows={5} defaultValue={o.description ?? ""} className={f} /></label>
        <label className="text-sm font-medium sm:col-span-2">Eligibility (as stated by the source)<textarea name="eligibility" rows={4} defaultValue={o.eligibility ?? ""} className={f} /></label>
        <label className="text-sm font-medium">Qualification level<input name="qualification_level" defaultValue={o.qualification_level ?? ""} className={f} /></label>
        <label className="text-sm font-medium">Experience level<input name="experience_level" defaultValue={o.experience_level ?? ""} className={f} /></label>
        <label className="text-sm font-medium">Funding type
          <select name="funding_type" defaultValue={o.funding_type ?? "unknown"} className={f}>{FUNDING.map((x) => <option key={x}>{x}</option>)}</select>
        </label>
        <div className="grid grid-cols-2 gap-2">
          <label className="text-sm font-medium">Amount<input name="funding_amount" defaultValue={o.funding_amount ?? ""} className={f} /></label>
          <label className="text-sm font-medium">Currency<input name="currency" maxLength={3} defaultValue={o.currency ?? ""} className={f} /></label>
        </div>
        <label className="text-sm font-medium">Deadline<input name="deadline" type="date" defaultValue={day} className={f} /></label>
        <label className="text-sm font-medium">Status
          <select name="state" defaultValue={o.state ?? "unknown"} className={f}>{STATES.map((x) => <option key={x}>{x}</option>)}</select>
        </label>
        <label className="text-sm font-medium">Verification
          <select name="verification" defaultValue={o.verification ?? "unverified"} className={f}>{VERIF.map((x) => <option key={x} value={x}>{x.replace(/_/g, " ")}</option>)}</select>
        </label>
        <label className="text-sm font-medium sm:col-span-2">Original source URL * (provenance)<input name="source_url" type="url" required defaultValue={o.source_url ?? ""} className={f} /></label>
        <label className="text-sm font-medium sm:col-span-2">Application URL<input name="application_url" type="url" defaultValue={o.application_url ?? ""} className={f} /></label>
        <fieldset className="sm:col-span-2">
          <legend className="text-sm font-medium">Categories</legend>
          <div className="mt-2 flex flex-wrap gap-3 text-sm">
            {CATEGORIES.map((c) => (
              <label key={c.slug} className="flex items-center gap-2"><input type="checkbox" name="categories" value={c.slug} defaultChecked={cats.includes(c.slug)} /> {c.name}</label>
            ))}
          </div>
        </fieldset>
        <div className="sm:col-span-2"><button className="rounded-full bg-navy px-8 py-3 font-semibold text-warm">Save</button></div>
      </form>
    </>
  );
}
