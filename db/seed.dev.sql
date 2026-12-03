-- DEVELOPMENT SEED DATA ONLY. Every row is flagged is_seed = true and shown
-- in the UI as "Development seed data". Never load this into production.
insert into categories (slug, sort_order) values
 ('education-scholarships',1),('global-jobs',2),('grants-funding',3),('travel-programmes',4),
 ('government-benefits',5),('tax-entitlements',6),('ngos-international-orgs',7),('business-entrepreneurship',8)
on conflict (slug) do nothing;

insert into countries (code, region, continent) values
 ('KE','Eastern Africa','Africa'),('CA','Northern America','Americas'),('DE','Western Europe','Europe')
on conflict (code) do nothing;

insert into providers (name, type, country_code) values
 ('Example University (seed)','university','CA'),('Example Employer GmbH (seed)','employer','DE');

insert into opportunities (title, description, provider_id, country_code, is_remote, funding_type, deadline,
  source_url, verification, publication, state, is_seed, last_checked_at)
select '[Dev seed] Example Master''s scholarship', 'Placeholder record for development.', p.id, 'CA', false,
  'fully_funded', now() + interval '60 days', 'https://example.org/seed/scholarship',
  'unverified', 'published', 'open', true, now()
from providers p where p.name like 'Example University%';

insert into opportunities (title, description, provider_id, country_code, is_remote, funding_type, deadline,
  source_url, verification, publication, state, is_seed, last_checked_at)
select '[Dev seed] Example remote engineering role', 'Placeholder record for development.', p.id, 'DE', true,
  'paid', now() + interval '30 days', 'https://example.org/seed/job',
  'unverified', 'published', 'open', true, now()
from providers p where p.name like 'Example Employer%';

insert into opportunity_categories select o.id, c.id from opportunities o, categories c
 where o.title like '%scholarship%' and c.slug='education-scholarships';
insert into opportunity_categories select o.id, c.id from opportunities o, categories c
 where o.title like '%remote engineering%' and c.slug='global-jobs';
