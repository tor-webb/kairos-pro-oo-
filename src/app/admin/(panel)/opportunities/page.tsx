import Link from "next/link";
import { getPool } from "@/lib/db";
import { setPublication } from "../../actions";

const STATUSES = ["pending_review", "draft", "published", "suspended", "archived", "rejected"];

const ACTIONS: Record<string, [string, string][]> = {
  draft: [["pending_review", "Submit for review"], ["published", "Publish"], ["rejected", "Reject"]],
  pending_review: [["published", "Approve & publish"], ["rejected", "Reject"]],
  published: [["suspended", "Suspend"], ["archived", "Archive"]],
  suspended: [["published", "Reinstate"], ["archived", "Archive"]],
  archived: [["draft", "Restore to draft"]],
  rejected: [["draft", "Restore to draft"]],
};

export default async function AdminOpportunities({ searchParams }: { searchParams: Promise<{ status?: string; q?: string }> }) {
  const { status, q } = await searchParams;
  const pool = getPool();
  if (!pool) return <p>Database is not configured.</p>;
  const args: unknown[] = [];
  const where: string[] = [];
  if (status && STATUSES.includes(status)) where.push(`o.publication = $${args.push(status)}`);
  if (q?.trim()) where.push(`o.title ilike '%' || $${args.push(q.trim())} || '%'`);
  const rows = (
    await pool.query(
      `select o.id, o.title, o.publication, o.verification, o.state, o.is_seed, o.country_code, p.name provider, o.updated_at
       from opportunities o left join providers p on p.id = o.provider_id
       ${where.length ? "where " + where.join(" and ") : ""}
       order by o.updated_at desc limit 100`,
      args,
    )
  ).rows;

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-3xl">Opportunities</h1>
        <Link href="/admin/opportunities/new" className="rounded-full bg-navy px-5 py-2 text-sm font-semibold text-warm">New opportunity</Link>
      </div>
      <form className="mt-4 flex flex-wrap gap-2 text-sm">
        <input name="q" defaultValue={q} placeholder="Search title…" className="rounded-full border border-navy/20 bg-white px-4 py-2" />
        <select name="status" defaultValue={status ?? ""} className="rounded-full border border-navy/20 bg-white px-4 py-2">
          <option value="">All statuses</option>
          {STATUSES.map((s) => <option key={s} value={s}>{s.replace("_", " ")}</option>)}
        </select>
        <button className="rounded-full border border-navy/20 px-4 py-2">Filter</button>
      </form>
      {rows.length === 0 ? (
        <p className="mt-8 text-navy/70">No opportunities match.</p>
      ) : (
        <ul className="mt-6 space-y-3">
          {rows.map((o) => (
            <li key={o.id} className="rounded-2xl bg-white p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <Link href={`/admin/opportunities/${o.id}`} className="font-semibold hover:underline">{o.title}</Link>
                  <p className="text-sm text-navy/60">
                    {[o.provider, o.country_code, o.verification.replace(/_/g, " "), o.state].filter(Boolean).join(" · ")}
                    {o.is_seed && " · seed"}
                  </p>
                  <span className="mt-1 inline-block rounded-full bg-navy/5 px-2.5 py-0.5 text-xs">{o.publication.replace("_", " ")}</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {(ACTIONS[o.publication] ?? []).map(([to, label]) => (
                    <form key={to} action={setPublication}>
                      <input type="hidden" name="id" value={o.id} />
                      <input type="hidden" name="to" value={to} />
                      <button className="rounded-full border border-navy/20 px-3 py-1 text-sm hover:border-teal">{label}</button>
                    </form>
                  ))}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
