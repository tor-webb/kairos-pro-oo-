import { getPool } from "@/lib/db";
import { createSource, updateSource } from "../../actions";

export default async function Sources({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  const pool = getPool();
  if (!pool) return <p>Database is not configured.</p>;
  const rows = (await pool.query("select * from sources order by created_at desc")).rows;
  const f = "mt-1 block w-full rounded-lg border border-navy/20 bg-white p-2.5";
  return (
    <>
      <h1 className="font-display text-3xl">Source registry</h1>
      <p className="mt-2 max-w-2xl text-sm text-navy/70">
        Collection must respect each source’s terms, API licence, robots policy, copyright and privacy law. A source can only be activated after its terms have been reviewed.
      </p>
      {error && <p role="alert" className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">{error === "terms" ? "Review the source’s terms before activating it." : "Please provide a name, an http(s) URL and a kind."}</p>}

      <form action={createSource} className="mt-6 grid gap-3 rounded-2xl bg-white p-5 sm:grid-cols-4">
        <label className="text-sm font-medium">Name<input name="name" required className={f} /></label>
        <label className="text-sm font-medium sm:col-span-2">Base URL<input name="base_url" type="url" required className={f} /></label>
        <label className="text-sm font-medium">Kind
          <select name="kind" className={f}><option>website</option><option>api</option><option>rss</option><option>partner</option></select>
        </label>
        <div className="sm:col-span-4"><button className="rounded-full bg-navy px-6 py-2 text-sm font-semibold text-warm">Add source</button></div>
      </form>

      {rows.length === 0 ? (
        <p className="mt-8 text-navy/70">No sources registered yet.</p>
      ) : (
        <ul className="mt-6 space-y-3">
          {rows.map((s) => (
            <li key={s.id} className="rounded-2xl bg-white p-4">
              <form action={updateSource} className="flex flex-wrap items-center justify-between gap-3">
                <input type="hidden" name="id" value={s.id} />
                <div>
                  <p className="font-semibold">{s.name} <span className="text-sm font-normal text-navy/60">({s.kind})</span></p>
                  <a href={s.base_url} target="_blank" rel="noopener noreferrer" className="text-sm text-teal-dark underline">{s.base_url}</a>
                  <p className="text-xs text-navy/60">Last run: {s.last_run_at ? new Date(s.last_run_at).toLocaleString("en-GB") : "never"}</p>
                </div>
                <div className="flex flex-wrap items-center gap-4 text-sm">
                  <label className="flex items-center gap-2"><input type="checkbox" name="terms_reviewed" defaultChecked={s.terms_reviewed} /> Terms reviewed</label>
                  <label className="flex items-center gap-2"><input type="checkbox" name="is_active" defaultChecked={s.is_active} /> Active</label>
                  <button className="rounded-full border border-navy/20 px-4 py-1.5">Save</button>
                </div>
              </form>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
