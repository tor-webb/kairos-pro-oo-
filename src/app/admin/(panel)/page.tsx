import Link from "next/link";
import { getPool } from "@/lib/db";

export default async function AdminHome() {
  const pool = getPool();
  if (!pool) return <p>Database is not configured.</p>;
  const [pub, reports, subs, recent] = await Promise.all([
    pool.query("select publication, count(*)::int n from opportunities group by publication"),
    pool.query("select count(*)::int n from reports where status='open'"),
    pool.query("select count(*)::int n from organisation_submissions where status='pending'"),
    pool.query("select created_at, action, entity, entity_id from audit_log order by id desc limit 15"),
  ]);
  const by = Object.fromEntries(pub.rows.map((r) => [r.publication, r.n]));
  const cards: [string, number, string][] = [
    ["Pending review", by.pending_review ?? 0, "/admin/opportunities?status=pending_review"],
    ["Drafts", by.draft ?? 0, "/admin/opportunities?status=draft"],
    ["Published", by.published ?? 0, "/admin/opportunities?status=published"],
    ["Open reports", reports.rows[0].n, "/admin/reports"],
    ["Pending submissions", subs.rows[0].n, "/admin/submissions"],
  ];
  return (
    <>
      <h1 className="font-display text-3xl">Control centre</h1>
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {cards.map(([t, n, href]) => (
          <Link key={t} href={href} className="rounded-2xl bg-white p-5 hover:shadow-md">
            <p className="font-display text-3xl">{n}</p>
            <p className="text-sm text-navy/70">{t}</p>
          </Link>
        ))}
      </div>
      <h2 className="font-display mt-10 text-xl">Recent activity (audit log)</h2>
      {recent.rowCount === 0 ? (
        <p className="mt-3 text-sm text-navy/70">No administrative actions recorded yet.</p>
      ) : (
        <ul className="mt-3 divide-y divide-navy/10 rounded-2xl bg-white text-sm">
          {recent.rows.map((r, i) => (
            <li key={i} className="flex flex-wrap justify-between gap-2 px-4 py-2">
              <span><strong>{r.action}</strong> · {r.entity} <span className="text-navy/50">{r.entity_id?.slice(0, 8)}</span></span>
              <time className="text-navy/60">{new Date(r.created_at).toLocaleString("en-GB")}</time>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
