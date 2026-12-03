import Link from "next/link";
import { CATEGORIES } from "@/lib/categories";
import { searchOpportunities, countryCounts } from "@/lib/opportunities";
import { CONTINENTS, continentBySlug, countryName, isCountryCode } from "@/lib/geo";
import { OpportunityCard } from "@/components/OpportunityCard";

export const dynamic = "force-dynamic";
export const metadata = { title: "Explore opportunities — KAIROS" };

type SP = Promise<{ q?: string; category?: string; country?: string; continent?: string; remote?: string }>;

export default async function SearchPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams;
  const q = sp.q?.trim() || undefined;
  const category = CATEGORIES.some((c) => c.slug === sp.category) ? sp.category : undefined;
  const country = isCountryCode(sp.country) ? sp.country.toUpperCase() : undefined;
  const continent = continentBySlug(sp.continent)?.slug;
  const remote = sp.remote === "1";

  const result = await searchOpportunities({ q, category, country, continent, remote, limit: 24 });
  const cc = await countryCounts();

  // Each active filter renders as a removable chip linking to the URL without it.
  const href = (omit: string) => {
    const p = new URLSearchParams();
    if (q && omit !== "q") p.set("q", q);
    if (category && omit !== "category") p.set("category", category);
    if (country && omit !== "country") p.set("country", country);
    if (continent && omit !== "continent") p.set("continent", continent);
    if (remote && omit !== "remote") p.set("remote", "1");
    const s = p.toString();
    return s ? `/search?${s}` : "/search";
  };
  const chips = [
    q && { k: "q", label: `“${q}”` },
    category && { k: "category", label: CATEGORIES.find((c) => c.slug === category)!.name },
    country && { k: "country", label: `Country: ${countryName(country)}` },
    continent && { k: "continent", label: `Continent: ${continentBySlug(continent)!.name}` },
    remote && { k: "remote", label: "Remote" },
  ].filter(Boolean) as { k: string; label: string }[];

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="font-display text-3xl">Explore opportunities</h1>
      <form action="/search" role="search" className="mt-6 flex flex-col gap-3 sm:flex-row">
        <label htmlFor="q" className="sr-only">Search</label>
        <input id="q" name="q" type="search" defaultValue={q} placeholder="Search scholarships, jobs, grants, countries or organisations…"
          className="w-full rounded-full border border-navy/20 bg-white px-6 py-3" />
        {category && <input type="hidden" name="category" value={category} />}
        {country && <input type="hidden" name="country" value={country} />}
        {continent && <input type="hidden" name="continent" value={continent} />}
        {remote && <input type="hidden" name="remote" value="1" />}
        <button className="rounded-full bg-navy px-8 py-3 font-semibold text-warm">Search</button>
      </form>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        {chips.map((c) => (
          <Link key={c.k} href={href(c.k)} aria-label={`Remove filter ${c.label}`}
            className="rounded-full bg-teal/10 px-3 py-1 text-sm text-teal-dark">
            {c.label} ✕
          </Link>
        ))}
        {chips.length > 0 && <Link href="/search" className="text-sm underline">Clear all</Link>}
      </div>

      <div className="mt-4 flex flex-wrap gap-2 text-sm">
        {CATEGORIES.map((c) => (
          <Link key={c.slug} href={`/search?${new URLSearchParams({ ...(q ? { q } : {}), category: c.slug })}`}
            className={`rounded-full border px-3 py-1 ${c.slug === category ? "border-teal bg-teal text-white" : "border-navy/20"}`}>
            {c.name}
          </Link>
        ))}
        <Link href={remote ? href("remote") : `/search?${new URLSearchParams({ ...(q ? { q } : {}), ...(category ? { category } : {}), remote: "1" })}`}
          className={`rounded-full border px-3 py-1 ${remote ? "border-teal bg-teal text-white" : "border-navy/20"}`}>
          Remote only
        </Link>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
        <span className="text-navy/60">Region:</span>
        {CONTINENTS.filter((c) => c.code !== "AN").map((c) => (
          <Link key={c.slug} href={`/search?${new URLSearchParams({ ...(q ? { q } : {}), ...(category ? { category } : {}), ...(remote ? { remote: "1" } : {}), continent: c.slug })}`}
            className={`rounded-full border px-3 py-1 ${c.slug === continent ? "border-teal bg-teal text-white" : "border-navy/20"}`}>
            {c.name}
          </Link>
        ))}
      </div>
      {cc.status === "ok" && Object.keys(cc.data).length > 0 && (
        <form action="/search" className="mt-4 flex items-center gap-2 text-sm">
          {q && <input type="hidden" name="q" value={q} />}
          {category && <input type="hidden" name="category" value={category} />}
          {remote && <input type="hidden" name="remote" value="1" />}
          <label htmlFor="country" className="text-navy/60">Country:</label>
          <select id="country" name="country" defaultValue={country ?? ""} className="rounded-lg border border-navy/20 bg-white p-2">
            <option value="">Anywhere</option>
            {Object.keys(cc.data).sort((a, b) => countryName(a).localeCompare(countryName(b))).map((c) => (
              <option key={c} value={c}>{countryName(c)} ({cc.data[c]})</option>
            ))}
          </select>
          <button className="rounded-full border border-navy/20 px-4 py-2">Apply</button>
        </form>
      )}

      <div className="mt-8">
        {result.status === "unavailable" ? (
          <p role="status" className="rounded-2xl border border-dashed border-navy/20 p-8 text-navy/70">
            Search is temporarily unavailable. {result.reason}
          </p>
        ) : result.data.items.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-navy/20 p-8 text-navy/70">
            No opportunities match. <Link href="/search" className="underline">Clear all filters</Link> to browse everything.
          </div>
        ) : (
          <>
            <p className="mb-4 text-sm text-navy/70">{result.data.total} opportunities</p>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {result.data.items.map((o) => <OpportunityCard key={o.id} o={o} />)}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
