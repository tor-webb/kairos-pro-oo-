-- KAIROS database schema (PostgreSQL 15+)
-- Phase 1 foundation. Public listings are readable by everyone (no auth).

create extension if not exists pgcrypto;
create extension if not exists pg_trgm;

-- ---------- Enums ----------
create type verification_status as enum (
  'official_source_verified','partner_verified','independently_reviewed',
  'unverified','flagged_for_review');
create type publication_status as enum ('draft','pending_review','published','suspended','archived','rejected');
create type opportunity_state as enum ('open','closed','expired','upcoming','unknown');
create type funding_type as enum ('fully_funded','partially_funded','paid','unpaid','grant','benefit','refund','none','unknown');
create type user_role as enum ('user','organisation','editor','admin');

-- ---------- Reference data ----------
create table categories (            -- configurable: new types need no rebuild
  id serial primary key,
  slug text unique not null,
  sort_order int not null default 0,
  is_active boolean not null default true
);
create table category_translations (
  category_id int references categories(id) on delete cascade,
  lang text not null,
  name text not null,
  description text,
  primary key (category_id, lang)
);

create table countries (
  code char(2) primary key,          -- ISO 3166-1 alpha-2
  region text,                       -- optional sub-region
  continent text not null
);
create table country_translations (
  country_code char(2) references countries(code) on delete cascade,
  lang text not null,
  name text not null,
  primary key (country_code, lang)
);

-- ---------- Sources & providers ----------
create table providers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  type text,                         -- university, employer, ngo, government, io
  country_code char(2) references countries(code),
  website text,
  created_at timestamptz not null default now()
);

create table sources (               -- source registry
  id uuid primary key default gen_random_uuid(),
  name text not null,
  base_url text not null,
  kind text not null check (kind in ('website','api','rss','partner')),
  terms_reviewed boolean not null default false,   -- ToS/robots/licence checked
  robots_allowed boolean,
  is_active boolean not null default false,
  check_interval_hours int not null default 24,
  last_run_at timestamptz,
  created_at timestamptz not null default now()
);

-- ---------- Opportunities ----------
create table opportunities (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  original_language text not null default 'en',
  provider_id uuid references providers(id),
  source_id uuid references sources(id),
  country_code char(2) references countries(code),  -- null = global / remote
  is_remote boolean not null default false,
  eligibility text,
  qualification_level text,
  experience_level text,
  funding_type funding_type not null default 'unknown',
  funding_amount numeric(14,2),
  currency char(3),
  deadline timestamptz,
  application_url text,
  source_url text not null,                 -- provenance is mandatory
  verification verification_status not null default 'unverified',
  publication publication_status not null default 'draft',
  state opportunity_state not null default 'unknown',
  is_sponsored boolean not null default false,
  is_seed boolean not null default false,   -- dev seed data must be labelled
  content_hash text,                        -- duplicate detection
  last_checked_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  search_vector tsvector
);
create index on opportunities (publication, state);
create index on opportunities (country_code);
create index on opportunities (deadline);
create index on opportunities (content_hash);
create index opportunities_search_idx on opportunities using gin (search_vector);
create index opportunities_title_trgm on opportunities using gin (title gin_trgm_ops);

create table opportunity_categories (
  opportunity_id uuid references opportunities(id) on delete cascade,
  category_id int references categories(id),
  primary key (opportunity_id, category_id)
);
create table opportunity_countries (   -- multi-country opportunities
  opportunity_id uuid references opportunities(id) on delete cascade,
  country_code char(2) references countries(code),
  primary key (opportunity_id, country_code)
);
create table opportunity_translations (
  opportunity_id uuid references opportunities(id) on delete cascade,
  lang text not null,
  title text not null,
  summary text,
  is_machine_translated boolean not null default true,
  primary key (opportunity_id, lang)
);

create function opportunities_tsv() returns trigger language plpgsql as $$
begin
  new.search_vector :=
    setweight(to_tsvector('simple', coalesce(new.title,'')), 'A') ||
    setweight(to_tsvector('simple', coalesce(new.description,'')), 'B') ||
    setweight(to_tsvector('simple', coalesce(new.eligibility,'')), 'C');
  new.updated_at := now();
  return new;
end $$;
create trigger opportunities_tsv_trg before insert or update on opportunities
  for each row execute function opportunities_tsv();

-- ---------- Discovery & moderation ----------
create table discovery_runs (
  id uuid primary key default gen_random_uuid(),
  source_id uuid references sources(id),
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  found int default 0, created int default 0, updated int default 0, errors int default 0,
  log text
);
create table reports (               -- suspicious listing reports
  id uuid primary key default gen_random_uuid(),
  opportunity_id uuid references opportunities(id) on delete cascade,
  reason text not null,
  details text,
  status text not null default 'open',
  created_at timestamptz not null default now()
);

-- ---------- Users (auth handled by Supabase Auth; profiles mirror it) ----------
create table profiles (
  id uuid primary key,               -- = auth.users.id
  display_name text,
  role user_role not null default 'user',
  preferred_lang text default 'en',
  plan text not null default 'free' check (plan in ('free','plus','premium','professional')),
  created_at timestamptz not null default now()
);
create table saved_opportunities (
  user_id uuid references profiles(id) on delete cascade,
  opportunity_id uuid references opportunities(id) on delete cascade,
  notes text,
  status text default 'saved',       -- saved, applying, applied, ...
  created_at timestamptz not null default now(),
  primary key (user_id, opportunity_id)
);
create table saved_searches (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references profiles(id) on delete cascade,
  query jsonb not null,
  alert_enabled boolean not null default false,
  created_at timestamptz not null default now()
);

create table organisations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  type text,
  contact_email text not null,
  status text not null default 'pending',
  created_at timestamptz not null default now()
);
create table organisation_submissions (   -- partner submissions & partnership requests
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid references organisations(id),
  payload jsonb not null,
  status text not null default 'pending',
  created_at timestamptz not null default now()
);

create table audit_log (
  id bigserial primary key,
  actor_id uuid,
  action text not null,
  entity text not null,
  entity_id text,
  diff jsonb,
  created_at timestamptz not null default now()
);

-- ---------- Row-level security (Supabase) ----------
alter table opportunities enable row level security;
create policy "public can read published" on opportunities
  for select using (publication = 'published');       -- no auth, no plan check
alter table saved_opportunities enable row level security;
create policy "owner only" on saved_opportunities
  using (user_id = auth.uid()) with check (user_id = auth.uid());
alter table saved_searches enable row level security;
create policy "owner only" on saved_searches
  using (user_id = auth.uid()) with check (user_id = auth.uid());
alter table profiles enable row level security;
-- Owners may read their profile; writes (incl. role/plan) go through server-side
-- API using the service role so users can never self-promote or self-upgrade.
create policy "owner read" on profiles for select using (id = auth.uid());

-- ---------- Lock down everything else (Supabase exposes public tables via the anon key) ----------
-- RLS enabled with NO policy = no access for anon/authenticated. The app reads/writes these
-- through its server-side database connection (table owner), never from the browser.
alter table providers enable row level security;
alter table sources enable row level security;
alter table discovery_runs enable row level security;
alter table reports enable row level security;
alter table organisations enable row level security;
alter table organisation_submissions enable row level security;
alter table audit_log enable row level security;
alter table categories enable row level security;
alter table category_translations enable row level security;
alter table countries enable row level security;
alter table country_translations enable row level security;
alter table opportunity_categories enable row level security;
alter table opportunity_countries enable row level security;
alter table opportunity_translations enable row level security;

-- Public reference data
create policy "public read" on categories for select using (is_active);
create policy "public read" on category_translations for select using (true);
create policy "public read" on countries for select using (true);
create policy "public read" on country_translations for select using (true);
create policy "public read" on providers for select using (true);
-- Join / translation rows are readable only for published opportunities
create policy "public read published" on opportunity_categories for select
  using (exists (select 1 from opportunities o where o.id = opportunity_id and o.publication = 'published'));
create policy "public read published" on opportunity_countries for select
  using (exists (select 1 from opportunities o where o.id = opportunity_id and o.publication = 'published'));
create policy "public read published" on opportunity_translations for select
  using (exists (select 1 from opportunities o where o.id = opportunity_id and o.publication = 'published'));
