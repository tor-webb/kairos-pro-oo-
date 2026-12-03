import { getPool } from "./db";
import { countriesInContinent } from "./geo";

export type Opportunity = {
  id: string;
  title: string;
  provider: string | null;
  country_code: string | null;
  is_remote: boolean;
  categories: string[];
  funding_type: string;
  funding_amount: string | null;
  currency: string | null;
  deadline: string | null;
  verification: string;
  state: string;
  source_url: string;
  application_url: string | null;
  last_checked_at: string | null;
  is_seed: boolean;
};

export type SearchParams = {
  q?: string;
  category?: string;
  country?: string;
  continent?: string;
  remote?: boolean;
  limit?: number;
  offset?: number;
};

export type Result<T> =
  | { status: "ok"; data: T }
  | { status: "unavailable"; reason: string };

const SELECT = `
  select o.id, o.title, p.name as provider, o.country_code, o.is_remote,
         coalesce(array_agg(distinct c.slug) filter (where c.slug is not null), '{}') as categories,
         o.funding_type, o.funding_amount, o.currency, o.deadline, o.verification,
         o.state, o.source_url, o.application_url, o.last_checked_at, o.is_seed
  from opportunities o
  left join providers p on p.id = o.provider_id
  left join opportunity_categories oc on oc.opportunity_id = o.id
  left join categories c on c.id = oc.category_id
`;

/**
 * Public search. Only filters the caller explicitly supplies are applied;
 * nothing is hidden based on nationality, residence or presumed eligibility.
 */
export async function searchOpportunities(
  p: SearchParams,
): Promise<Result<{ items: Opportunity[]; total: number }>> {
  const pool = getPool();
  if (!pool) return { status: "unavailable", reason: "Database is not configured." };

  const where = ["o.publication = 'published'"];
  const args: unknown[] = [];
  const add = (v: unknown) => (args.push(v), `$${args.length}`);

  if (p.q?.trim()) {
    const ph = add(p.q.trim());
    where.push(
      `(o.search_vector @@ websearch_to_tsquery('simple', ${ph}) or o.title ilike '%' || ${ph} || '%')`,
    );
  }
  if (p.category) {
    where.push(
      `exists (select 1 from opportunity_categories x join categories cc on cc.id = x.category_id
               where x.opportunity_id = o.id and cc.slug = ${add(p.category)})`,
    );
  }
  if (p.country) {
    where.push(
      `(o.country_code = ${add(p.country.toUpperCase())} or exists (
         select 1 from opportunity_countries oc2 where oc2.opportunity_id = o.id and oc2.country_code = $${args.length}))`,
    );
  }
  if (p.continent) {
    const codes = countriesInContinent(p.continent);
    if (codes.length) {
      const ph = add(codes);
      where.push(
        `(o.country_code = any(${ph}::char(2)[]) or exists (
           select 1 from opportunity_countries oc3 where oc3.opportunity_id = o.id and oc3.country_code = any(${ph}::char(2)[])))`,
      );
    }
  }
  if (p.remote) where.push("o.is_remote = true");

  const limit = Math.min(Math.max(p.limit ?? 20, 1), 50);
  const offset = Math.max(p.offset ?? 0, 0);
  const whereSql = `where ${where.join(" and ")}`;

  try {
    const items = await pool.query(
      `${SELECT} ${whereSql} group by o.id, p.name
       order by (o.state = 'open') desc, o.deadline asc nulls last, o.created_at desc
       limit ${limit} offset ${offset}`,
      args,
    );
    const total = await pool.query(`select count(*)::int as n from opportunities o ${whereSql}`, args);
    return { status: "ok", data: { items: items.rows, total: total.rows[0].n } };
  } catch (e) {
    console.error("search failed", e);
    return { status: "unavailable", reason: "The opportunity database could not be reached." };
  }
}

export async function featuredOpportunities(limit = 6) {
  return searchOpportunities({ limit });
}

export async function categoryCounts(): Promise<Result<Record<string, number>>> {
  const pool = getPool();
  if (!pool) return { status: "unavailable", reason: "Database is not configured." };
  try {
    const r = await pool.query(
      `select c.slug, count(*)::int as n
       from opportunity_categories oc
       join categories c on c.id = oc.category_id
       join opportunities o on o.id = oc.opportunity_id and o.publication = 'published'
       group by c.slug`,
    );
    return { status: "ok", data: Object.fromEntries(r.rows.map((x) => [x.slug, x.n])) };
  } catch (e) {
    console.error("counts failed", e);
    return { status: "unavailable", reason: "The opportunity database could not be reached." };
  }
}

/** Published-opportunity counts per country (real data only). */
export async function countryCounts(): Promise<Result<Record<string, number>>> {
  const pool = getPool();
  if (!pool) return { status: "unavailable", reason: "Database is not configured." };
  try {
    const r = await pool.query(
      `select code, count(distinct id)::int as n from (
         select o.id, o.country_code as code from opportunities o where o.publication='published' and o.country_code is not null
         union all
         select o.id, oc.country_code from opportunities o join opportunity_countries oc on oc.opportunity_id=o.id
           where o.publication='published'
       ) t group by code`,
    );
    return { status: "ok", data: Object.fromEntries(r.rows.map((x) => [x.code, x.n])) };
  } catch (e) {
    console.error("country counts failed", e);
    return { status: "unavailable", reason: "The opportunity database could not be reached." };
  }
}

export type OpportunityDetail = Opportunity & {
  description: string | null;
  eligibility: string | null;
  qualification_level: string | null;
  experience_level: string | null;
  original_language: string;
  is_sponsored: boolean;
  created_at: string;
  updated_at: string;
};

export async function getOpportunity(id: string): Promise<Result<OpportunityDetail | null>> {
  const pool = getPool();
  if (!pool) return { status: "unavailable", reason: "Database is not configured." };
  if (!/^[0-9a-f-]{36}$/i.test(id)) return { status: "ok", data: null };
  try {
    const r = await pool.query(
      `${SELECT.replace("o.is_seed", "o.is_seed, o.description, o.eligibility, o.qualification_level, o.experience_level, o.original_language, o.is_sponsored, o.created_at, o.updated_at")}
       where o.id = $1 and o.publication = 'published' group by o.id, p.name`,
      [id],
    );
    return { status: "ok", data: r.rows[0] ?? null };
  } catch (e) {
    console.error("detail failed", e);
    return { status: "unavailable", reason: "The opportunity database could not be reached." };
  }
}
