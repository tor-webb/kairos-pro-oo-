# KAIROS — Engineering Plan (Phase 0)

Source of truth: *KAIROS Product Master Brief v2.0* (3 Dec 2026).

## 1. Repository assessment
The repository `tor-webb/kairos-pro-oo-` was **empty** (no commits, framework, database, auth or deployment config) at the start of this work. Nothing to preserve; greenfield.

## 2. Architecture
Modular monolith — no microservices until needed.

| Layer | Choice |
|---|---|
| Frontend + API | Next.js (App Router), TypeScript, Tailwind CSS |
| Database | PostgreSQL (Supabase-compatible) |
| Auth | Supabase Auth (Phase 1 foundation, wired in Phase 7) |
| Search | PostgreSQL full-text + trigram; Meilisearch/OpenSearch later |
| Workers | Queue + worker process for discovery connectors (Phase 5) |
| i18n | Locale-prefixed routes (`/en`, `/ar`…), message catalogues, `dir="rtl"` for Arabic (Phase 8) |
| Hosting | Vercel + managed Postgres |

Principles enforced in code: public listings readable without login; filters are opt-in and removable; no plan check on public reads; every published record carries `source_url`; seed data flagged `is_seed`.

## 3. Database ERD (summary)
```
categories 1─* category_translations      countries 1─* country_translations
providers 1─* opportunities *─1 sources    sources 1─* discovery_runs
opportunities *─* categories  (opportunity_categories)
opportunities *─* countries   (opportunity_countries)
opportunities 1─* opportunity_translations
opportunities 1─* reports
profiles 1─* saved_opportunities *─1 opportunities
profiles 1─* saved_searches
organisations 1─* organisation_submissions
audit_log (all admin actions)
```
Full DDL: [`db/schema.sql`](../db/schema.sql).

## 4. API structure (Phase 1–3 scope)
| Route | Purpose |
|---|---|
| `GET /api/search` | Keyword + filters (`q, category, country, remote, funding, deadline, verified`) |
| `GET /api/opportunities/featured` | Featured published records |
| `GET /api/opportunities/:id` | Detail incl. provenance |
| `GET /api/categories` | Category list with counts (real) |
| `GET /api/countries` | Countries having published records |
| `POST /api/reports` | Report suspicious listing |
| `POST /api/organisations/submit` | Partner submission / partnership request |
| `/api/admin/*` | Approve/reject/edit/suspend/archive, sources (Phase 4, server-side RBAC) |

All endpoints return real DB data; when no database is configured they return an explicit "unavailable/empty" state — never fabricated listings.

## 5. Landing page — visual direction
Midnight navy `#0B1F3A`, warm white `#FAF8F3`, teal `#0F8B8D`, muted gold `#B8963E`. Distinctive display serif for headlines paired with a clean sans for UI; minimal, no heavy gradients/glass. Hero → search → globe/map → 8 categories → featured (real data) → explore the world → how it works → trust → Advisor → languages → organisations → final CTA → footer (only links with real destinations).

## 6. Milestones
0 Plan ✅ · 1 Foundation (this PR) · 2 Landing page · 3 Public directory · 4 Admin · 5 Discovery engine · 6 Verification · 7 User workspace · 8 Multilingual/RTL · 9 Advisor · 10 Monetisation · 11 Expansion.
Each milestone reported with: completed, files, DB changes, tests, results, deployment, limitations, next step.

## 7. Technical risks
- **Scraping legality/ToS** — connectors only for sources with reviewed terms (`sources.terms_reviewed`).
- **Stale/expired listings** — scheduled re-checks; `state` separate from `verification`.
- **Scam listings** — admin approval at launch, report flow, provenance mandatory.
- **Machine translation quality** — flagged `is_machine_translated`; original always preserved.
- **Search quality across languages** — start with `simple` config; add per-language configs/engine later.
- **Data protection** — Kenya DPA 2019 review before collecting personal data.
- **Brand** — "KAIROS" trademark/domain/company-name checks pending.

## 8. Decisions requiring owner approval
1. Hosting accounts (Vercel, Supabase) and who owns them.
2. Brand clearance for "KAIROS" (trademark, domain, socials).
3. First approved source(s) for the MVP connector (scholarships and/or jobs).
4. Payment provider for target markets (Phase 10).
5. Legal review of Terms/Privacy before launch.
6. Whether "Opportunity Advisor" uses an external LLM API (cost, data handling).
