-- Structured facts from the apply form, so stories can later be grouped into SEO pages
-- (e.g. all founders whose first customers came from Reddit). Run after 20261209120000_story_flow.sql.
-- Safe to run twice. Allowed values live in app/lib/taxonomy.ts and are checked on the server.

alter table public.applications
  add column if not exists product_type text,
  add column if not exists first_customer_channel text,
  add column if not exists started_month date,              -- first day of the month they started
  add column if not exists days_to_first_customer integer,  -- midpoint of the chosen range
  add column if not exists tools text[] not null default '{}',
  add column if not exists revenue_public boolean not null default false;

create index if not exists applications_channel_idx on public.applications (first_customer_channel);
create index if not exists applications_product_type_idx on public.applications (product_type);
create index if not exists applications_tools_idx on public.applications using gin (tools);
