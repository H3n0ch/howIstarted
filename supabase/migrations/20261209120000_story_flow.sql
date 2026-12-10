-- Story questionnaire flow. Run once in the Supabase SQL editor (or `supabase db push`).
-- Safe to run twice. All access goes through the service role key on the server;
-- RLS is on with no policies, so the anon key can neither read nor write anything here.

-- 0. Base tables (from supabase/schema.sql), in case this is a fresh project.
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
);

create index if not exists applications_created_at_idx on public.applications (created_at desc);

create table if not exists public.subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  source text,
  confirm_token uuid,
  confirmed boolean not null default false,
  confirmed_at timestamptz,
  created_at timestamptz not null default now()
);

alter table public.applications enable row level security;
alter table public.subscribers enable row level security;

-- 1. applications: token, new status set, completion time, IP hash for rate limiting
alter table public.applications
  add column if not exists story_token uuid not null default gen_random_uuid(),
  add column if not exists questionnaire_completed_at timestamptz,
  add column if not exists ip_hash text;

create unique index if not exists applications_story_token_key on public.applications (story_token);
create index if not exists applications_ip_hash_created_idx on public.applications (ip_hash, created_at desc);
create index if not exists applications_status_idx on public.applications (status);

-- Old statuses were new/contacted/booked/rejected. Map them before the new check goes on.
alter table public.applications drop constraint if exists applications_status_check;
update public.applications
  set status = case status when 'booked' then 'video' else 'new' end
  where status not in ('new', 'story', 'video', 'rejected');
alter table public.applications alter column status set default 'new';
alter table public.applications
  add constraint applications_status_check check (status in ('new', 'story', 'video', 'rejected'));

-- 2. story_answers: one row per application, upserted on every step
create table if not exists public.story_answers (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null unique references public.applications (id) on delete cascade,
  answers jsonb not null default '{}'::jsonb,          -- keyed by question id (q1, q2, ...)
  current_step integer not null default 0,              -- where the email link resumes
  revenue_screenshot_path text,                         -- path inside the revenue-proofs bucket
  consent_publish boolean not null default false,
  open_to_video boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.story_answers enable row level security;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create or replace trigger story_answers_set_updated_at
  before update on public.story_answers
  for each row execute function public.set_updated_at();

-- 3. Private bucket for revenue screenshots (5 MB, images and PDF).
-- storage.objects has RLS on and we add no policies: only the service role can read or write.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'revenue-proofs',
  'revenue-proofs',
  false,
  5242880,
  array['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'image/heic', 'application/pdf']
)
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;
