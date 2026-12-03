# KAIROS — Discover. Connect. Advance.

Global opportunity discovery platform. See `docs/ENGINEERING_PLAN.md` for architecture, ERD, API, milestones, risks and open decisions.

## Local development
```bash
npm install
createdb kairos
psql kairos -f db/schema.sql      # on Supabase: auth.uid() already exists
psql kairos -f db/countries.sql   # reference data (ISO countries + continent)
psql kairos -f db/seed.dev.sql    # DEV ONLY – rows are flagged is_seed and labelled in the UI
cp .env.example .env.local        # set DATABASE_URL
npm run dev
```
Without `DATABASE_URL` the site shows explicit "unavailable" states — it never fabricates listings.

## Deploying (Vercel + Supabase)
1. Supabase: run `db/schema.sql` then `db/countries.sql` in the SQL editor (skip `db/seed.dev.sql` in production).
2. Vercel: import this repo (framework: Next.js, no config needed) and set `DATABASE_URL` to the Supabase **pooled** connection string (Settings → Database → Connection pooling).
3. Deploy. Without `DATABASE_URL` the site still builds and shows explicit "unavailable" states.

Known: the report/submission rate limiter is in-memory per instance; swap for a shared store before heavy traffic.

## Admin control centre (`/admin`)
Disabled unless `ADMIN_PASSWORD` is set. Provides the moderation queue (approve / reject / suspend / archive / restore), listing editor with duplicate detection, source registry (activation requires a terms review), reports, organisation submissions and an audit log of every action. This is an **interim** password gate (signed httpOnly cookie, server-side checks on every page and action); it is replaced by Supabase Auth + role-based access in the user-accounts milestone.

## Status
Milestone 1 (foundation) + slices of 2/3: landing page, real DB-backed search with removable filters, category pages via filters, featured section, `/api/search`, `/api/categories`, `/api/opportunities/featured`.

Also: admin control centre, interactive world map (counts from the database), country/continent/remote filters, opportunity detail pages with provenance, report-a-listing, organisation submissions, trust section.
