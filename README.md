# KAIROS — Discover. Connect. Advance.

Global opportunity discovery platform. See `docs/ENGINEERING_PLAN.md` for architecture, ERD, API, milestones, risks and open decisions.

## Local development
```bash
npm install
createdb kairos
psql kairos -f db/schema.sql      # on Supabase: auth.uid() already exists
psql kairos -f db/seed.dev.sql    # DEV ONLY – rows are flagged is_seed and labelled in the UI
cp .env.example .env.local        # set DATABASE_URL
npm run dev
```
Without `DATABASE_URL` the site shows explicit "unavailable" states — it never fabricates listings.

## Status
Milestone 1 (foundation) + first slice of 2/3: landing page, real DB-backed search with removable filters, category pages via filters, featured section, `/api/search`, `/api/categories`, `/api/opportunities/featured`.
