import Link from "next/link";
import { notFound } from "next/navigation";
import { getOpportunity } from "@/lib/opportunities";
import { countryName } from "@/lib/geo";
import { CATEGORIES } from "@/lib/categories";
import { ReportForm } from "@/components/ReportForm";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ id: string }> };

const fmt = (d: string | null) => (d ? new Date(d).toLocaleDateString("en-GB", { dateStyle: "long" }) : null);

export async function generateMetadata({ params }: Props) {
  const r = await getOpportunity((await params).id);
  return { title: r.status === "ok" && r.data ? `${r.data.title} — KAIROS` : "Opportunity — KAIROS" };
}

export default async function OpportunityPage({ params }: Props) {
  const { id } = await params;
  const r = await getOpportunity(id);
  if (r.status === "unavailable") {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <p role="status" className="rounded-2xl border border-dashed border-navy/20 p-8">This opportunity is temporarily unavailable. {r.reason}</p>
      </div>
    );
  }
  if (!r.data) notFound();
  const o = r.data;
  const inactive = o.state === "closed" || o.state === "expired";
  const rows: [string, string | null][] = [
    ["Provider", o.provider],
    ["Location", o.is_remote ? "Remote" : o.country_code ? countryName(o.country_code) : null],
    ["Funding", o.funding_amount && o.currency ? `${o.currency} ${Number(o.funding_amount).toLocaleString("en")}` : o.funding_type !== "unknown" ? o.funding_type.replace(/_/g, " ") : null],
    ["Deadline", fmt(o.deadline)],
    ["Qualification", o.qualification_level],
    ["Experience", o.experience_level],
    ["Status", o.state],
    ["Verification", o.verification.replace(/_/g, " ")],
    ["Last checked", fmt(o.last_checked_at)],
  ];

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <Link href="/search" className="text-sm text-teal-dark hover:underline">← Back to all opportunities</Link>
      {o.is_seed && <p className="mt-4 rounded-lg bg-gold/20 px-3 py-2 text-sm">Development seed data — not a real opportunity.</p>}
      {inactive && <p role="status" className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">This opportunity is {o.state}. Check the original source for updates.</p>}
      {o.is_sponsored && <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-navy/60">Sponsored — sponsorship does not mean verified or endorsed</p>}
      <h1 className="font-display mt-4 text-3xl leading-tight">{o.title}</h1>
      <div className="mt-3 flex flex-wrap gap-2">
        {o.categories.map((s) => (
          <Link key={s} href={`/search?category=${s}`} className="rounded-full bg-teal/10 px-3 py-1 text-sm text-teal-dark">
            {CATEGORIES.find((c) => c.slug === s)?.name ?? s}
          </Link>
        ))}
      </div>

      <dl className="mt-8 grid gap-x-8 gap-y-3 rounded-2xl bg-white p-6 sm:grid-cols-2">
        {rows.filter(([, v]) => v).map(([k, v]) => (
          <div key={k}>
            <dt className="text-xs uppercase tracking-wide text-navy/60">{k}</dt>
            <dd className="capitalize">{v}</dd>
          </div>
        ))}
      </dl>

      {o.description && <section className="mt-8"><h2 className="font-display text-xl">About</h2><p className="mt-2 whitespace-pre-line text-navy/80">{o.description}</p></section>}
      <section className="mt-8">
        <h2 className="font-display text-xl">Eligibility</h2>
        <p className="mt-2 whitespace-pre-line text-navy/80">
          {o.eligibility ?? "Eligibility criteria were not stated in the source. Check the original source before applying."}
        </p>
      </section>

      <section className="mt-8 rounded-2xl border border-navy/10 bg-white p-6">
        <h2 className="font-display text-xl">Source</h2>
        <p className="mt-1 text-sm text-navy/70">Always confirm details with the provider. KAIROS does not guarantee admission, employment or funding.</p>
        <div className="mt-4 flex flex-wrap gap-4 text-sm font-semibold">
          <a href={o.source_url} target="_blank" rel="noopener noreferrer" className="text-teal-dark underline-offset-4 hover:underline">Original source ↗</a>
          {o.application_url && <a href={o.application_url} target="_blank" rel="noopener noreferrer" className="rounded-full bg-navy px-5 py-2 text-warm">Apply with the provider ↗</a>}
        </div>
      </section>

      <div className="mt-8"><ReportForm opportunityId={o.id} /></div>
    </div>
  );
}
