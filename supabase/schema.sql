-- Pinned, phase 1 tables. Run once in the Supabase SQL editor.
-- The site writes with the service role key from server actions only.
-- RLS is on and there are no public policies, so the anon key can neither read nor write.

create table if not exists public.applications (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  product_name text not null,
  product_url text not null,
  revenue_monthly_usd integer,
  first_customers_story text not null,
  social_handle text,
  created_at timestamptz not null default now(),
  status text not null default 'new'
    check (status in ('new', 'contacted', 'booked', 'rejected'))
);

create index if not exists applications_created_at_idx on public.applications (created_at desc);

create table if not exists public.subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  source text,
  confirm_token uuid,
  confirmed boolean not null default false,
  confirmed_at timestamptz,
  consent_text text,
  signup_ip text,
  confirm_ip text,
  created_at timestamptz not null default now()
);

alter table public.applications enable row level security;
alter table public.subscribers enable row level security;
