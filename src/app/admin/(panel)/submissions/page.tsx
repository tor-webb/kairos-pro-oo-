import { getPool } from "@/lib/db";
import { setSubmissionStatus } from "../../actions";

export default async function Submissions() {
  const pool = getPool();
  if (!pool) return <p>Database is not configured.</p>;
  const rows = (
    await pool.query(
      `select s.id, s.payload, s.status, s.created_at, o.name, o.type, o.contact_email
       from organisation_submissions s left join organisations o on o.id = s.organisation_id
       order by (s.status='pending') desc, s.created_at desc limit 100`,
    )
  ).rows;
  return (
    <>
      <h1 className="font-display text-3xl">Organisation submissions</h1>
      {rows.length === 0 ? (
        <p className="mt-6 text-navy/70">No submissions.</p>
      ) : (
        <ul className="mt-6 space-y-3">
          {rows.map((s) => (
            <li key={s.id} className="rounded-2xl bg-white p-4">
              <p className="text-sm text-navy/60">
                {new Date(s.created_at).toLocaleString("en-GB")} · {s.payload.kind?.replace("_", " ")} · <strong>{s.status}</strong>
              </p>
              <p className="font-semibold">{s.name} <span className="text-sm font-normal text-navy/60">({s.type?.replace(/_/g, " ")})</span></p>
              <a href={`mailto:${s.contact_email}`} className="text-sm text-teal-dark underline">{s.contact_email}</a>
              <p className="mt-2 whitespace-pre-line text-sm">{s.payload.message}</p>
              {s.payload.opportunityUrl && (
                <a href={s.payload.opportunityUrl} target="_blank" rel="noopener noreferrer" className="mt-1 block text-sm underline">{s.payload.opportunityUrl}</a>
              )}
              {s.status === "pending" && (
                <div className="mt-3 flex gap-2 text-sm">
                  {["accepted", "declined"].map((st) => (
                    <form key={st} action={setSubmissionStatus}>
                      <input type="hidden" name="id" value={s.id} />
                      <input type="hidden" name="status" value={st} />
                      <button className="rounded-full border border-navy/20 px-3 py-1 capitalize hover:border-teal">{st === "accepted" ? "Accept" : "Decline"}</button>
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
