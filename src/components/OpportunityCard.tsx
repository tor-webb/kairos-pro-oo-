import Link from "next/link";
import type { Opportunity } from "@/lib/opportunities";
import { countryName } from "@/lib/geo";

const VERIFICATION: Record<string, string> = {
  official_source_verified: "Official Source Verified",
  partner_verified: "Partner Verified",
  independently_reviewed: "Independently Reviewed",
  unverified: "Unverified",
  flagged_for_review: "Flagged for Review",
};

const STATE: Record<string, string> = {
  open: "Open",
  closed: "Closed",
  expired: "Expired",
  upcoming: "Upcoming",
  unknown: "Status unknown",
};

function funding(o: Opportunity) {
  if (o.funding_amount && o.currency) return `${o.currency} ${Number(o.funding_amount).toLocaleString("en")}`;
  return o.funding_type === "unknown" ? null : o.funding_type.replace(/_/g, " ");
}

export function OpportunityCard({ o }: { o: Opportunity }) {
  const inactive = o.state === "closed" || o.state === "expired";
  const money = funding(o);
  return (
    <article className={`flex flex-col rounded-2xl border border-navy/10 bg-white p-5 ${inactive ? "opacity-70" : ""}`}>
      <div className="mb-3 flex flex-wrap items-center gap-2 text-xs">
        <span className="rounded-full bg-teal/10 px-2.5 py-1 font-medium text-teal-dark">
          {VERIFICATION[o.verification] ?? o.verification}
        </span>
        <span className={`rounded-full px-2.5 py-1 font-medium ${inactive ? "bg-red-50 text-red-700" : "bg-navy/5 text-navy"}`}>
          {STATE[o.state] ?? o.state}
        </span>
        {o.is_seed && <span className="rounded-full bg-gold/20 px-2.5 py-1 font-medium text-navy">Development seed data</span>}
      </div>
      <h3 className="font-display text-lg leading-snug text-navy">{o.title}</h3>
      <p className="mt-1 text-sm text-navy/70">
        {[o.provider, o.is_remote ? "Remote" : o.country_code ? countryName(o.country_code) : null].filter(Boolean).join(" · ")}
      </p>
      <dl className="mt-3 space-y-1 text-sm text-navy/80">
        {money && <div><dt className="inline font-medium">Funding: </dt><dd className="inline capitalize">{money}</dd></div>}
        {o.deadline && (
          <div>
            <dt className="inline font-medium">Deadline: </dt>
            <dd className="inline">{new Date(o.deadline).toLocaleDateString("en-GB", { dateStyle: "medium" })}</dd>
          </div>
        )}
        {o.last_checked_at && (
          <div className="text-navy/60">
            <dt className="inline">Last checked: </dt>
            <dd className="inline">{new Date(o.last_checked_at).toLocaleDateString("en-GB", { dateStyle: "medium" })}</dd>
          </div>
        )}
      </dl>
      <div className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-sm font-semibold">
        <Link href={`/opportunities/${o.id}`} className="text-teal-dark underline-offset-4 hover:underline">View details</Link>
        <a href={o.source_url} target="_blank" rel="noopener noreferrer" className="text-navy/70 underline-offset-4 hover:underline">Original source ↗</a>
      </div>
    </article>
  );
}
