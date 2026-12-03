import Link from "next/link";
import { getPool } from "@/lib/db";
import { resolveReport } from "../../actions";

export default async function Reports() {
  const pool = getPool();
  if (!pool) return <p>Database is not configured.</p>;
  const rows = (
    await pool.query(
      `select r.id, r.reason, r.details, r.status, r.created_at, o.id oid, o.title
       from reports r join opportunities o on o.id = r.opportunity_id
       order by (r.status='open') desc, r.created_at desc limit 100`,
    )
  ).rows;
  return (
    <>
      <h1 className="font-display text-3xl">Reports</h1>
      {rows.length === 0 ? (
        <p className="mt-6 text-navy/70">No reports.</p>
      ) : (
        <ul className="mt-6 space-y-3">
          {rows.map((r) => (
            <li key={r.id} className="rounded-2xl bg-white p-4">
              <p className="text-sm text-navy/60">{new Date(r.created_at).toLocaleString("en-GB")} · {r.reason} · <strong>{r.status}</strong></p>
              <Link href={`/admin/opportunities/${r.oid}`} className="font-semibold hover:underline">{r.title}</Link>
              {r.details && <p className="mt-1 whitespace-pre-line text-sm">{r.details}</p>}
              {r.status === "open" && (
                <div className="mt-3 flex flex-wrap gap-2 text-sm">
                  {[["resolved", "1", "Resolve & flag listing"], ["resolved", "", "Resolve"], ["dismissed", "", "Dismiss"]].map(([status, flag, label]) => (
                    <form key={label} action={resolveReport}>
                      <input type="hidden" name="id" value={r.id} />
                      <input type="hidden" name="status" value={status} />
                      {flag && <input type="hidden" name="flag" value="1" />}
                      <button className="rounded-full border border-navy/20 px-3 py-1 hover:border-teal">{label}</button>
                    </form>
                  ))}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
