import Link from "next/link";
import { CATEGORIES } from "@/lib/categories";
import { categoryCounts, featuredOpportunities } from "@/lib/opportunities";
import { OpportunityCard } from "@/components/OpportunityCard";

export const dynamic = "force-dynamic";

const EXAMPLES = [
  "Fully funded Master's scholarships",
  "Remote international jobs",
  "Startup grants",
  "International fellowships",
];

const STEPS = [
  ["Discover opportunities", "Browse or search every public listing — no account needed."],
  ["Understand the eligibility requirements", "Criteria are shown clearly. Nothing is hidden because you might not qualify."],
  ["Check the original source", "Every listing links to its source, with the date we last checked it."],
  ["Take the next step", "Apply directly with the provider. KAIROS does not guarantee admission, employment or funding."],
];

export default async function Home() {
  const [featured, counts] = await Promise.all([featuredOpportunities(6), categoryCounts()]);

  return (
    <>
      <section className="relative overflow-hidden bg-navy text-warm">
        <div className="mx-auto max-w-6xl px-4 py-20 sm:py-28">
          <p className="text-xs font-semibold tracking-[0.3em] text-gold">OPPORTUNITY HAS NO BORDERS</p>
          <h1 className="font-display mt-5 max-w-3xl text-4xl leading-tight sm:text-6xl">
            Your next opportunity could be anywhere.
          </h1>
          <p className="mt-6 max-w-2xl text-lg text-warm/80">
            Discover scholarships, jobs, grants, international programmes and more — from trusted sources around the
            world. Explore freely, compare the criteria and take your next step.
          </p>

          <form action="/search" method="get" role="search" className="mt-10 flex max-w-2xl flex-col gap-3 sm:flex-row">
            <label htmlFor="q" className="sr-only">Search opportunities</label>
            <input
              id="q"
              name="q"
              type="search"
              placeholder="Search scholarships, jobs, grants, countries or organisations…"
              className="w-full rounded-full bg-white px-6 py-4 text-navy placeholder:text-navy/50"
            />
            <button type="submit" className="rounded-full bg-teal px-8 py-4 font-semibold text-white hover:bg-teal-dark">
              Search
            </button>
          </form>
          <p className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-sm text-warm/70">
            Try:
            {EXAMPLES.map((e) => (
              <Link key={e} href={`/search?q=${encodeURIComponent(e)}`} className="underline underline-offset-4 hover:text-warm">
                {e}
              </Link>
            ))}
          </p>
          <div className="mt-10 flex flex-wrap gap-3">
            <Link href="/search" className="rounded-full bg-gold px-6 py-3 text-sm font-bold tracking-wide text-navy">
              EXPLORE OPPORTUNITIES
            </Link>
            <Link href="/#how-it-works" className="rounded-full border border-warm/40 px-6 py-3 text-sm font-bold tracking-wide">
              SEE HOW KAIROS WORKS
            </Link>
          </div>
        </div>
      </section>

      <section id="categories" className="mx-auto max-w-6xl scroll-mt-20 px-4 pt-20">
        <h2 className="font-display text-3xl">Explore opportunity categories</h2>
        <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {CATEGORIES.map((c) => {
            const n = counts.status === "ok" ? (counts.data[c.slug] ?? 0) : null;
            return (
              <li key={c.slug}>
                <Link
                  href={`/search?category=${c.slug}`}
                  className="flex h-full flex-col rounded-2xl border border-navy/10 bg-white p-5 transition hover:border-teal hover:shadow-md"
                >
                  <span className="font-display text-lg">{c.name}</span>
                  <span className="mt-2 text-sm text-navy/70">{c.blurb}</span>
                  {n !== null && <span className="mt-4 text-xs font-semibold text-teal-dark">{n} published</span>}
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="mx-auto max-w-6xl px-4 pt-20" aria-labelledby="featured">
        <div className="flex items-end justify-between">
          <h2 id="featured" className="font-display text-3xl">Featured opportunities</h2>
          <Link href="/search" className="text-sm font-semibold text-teal-dark hover:underline">View all →</Link>
        </div>
        <div className="mt-8">
          {featured.status === "unavailable" ? (
            <p role="status" className="rounded-2xl border border-dashed border-navy/20 p-8 text-navy/70">
              Opportunities are temporarily unavailable. {featured.reason} Please try again shortly.
            </p>
          ) : featured.data.items.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-navy/20 p-8 text-navy/70">
              No opportunities have been published yet. Check back soon.
            </p>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {featured.data.items.map((o) => <OpportunityCard key={o.id} o={o} />)}
            </div>
          )}
        </div>
      </section>

      <section id="how-it-works" className="mx-auto max-w-6xl scroll-mt-20 px-4 pt-20">
        <h2 className="font-display text-3xl">How KAIROS works</h2>
        <ol className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map(([t, d], i) => (
            <li key={t} className="rounded-2xl bg-white p-5">
              <span className="font-display text-3xl text-gold">{i + 1}</span>
              <h3 className="mt-2 font-semibold">{t}</h3>
              <p className="mt-1 text-sm text-navy/70">{d}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="mx-auto mt-20 max-w-6xl px-4">
        <div className="rounded-3xl bg-navy px-8 py-14 text-center text-warm">
          <h2 className="font-display text-3xl">The world is full of opportunities. Start discovering yours.</h2>
          <Link href="/search" className="mt-8 inline-block rounded-full bg-gold px-8 py-3 text-sm font-bold tracking-wide text-navy">
            EXPLORE KAIROS
          </Link>
        </div>
      </section>
    </>
  );
}
