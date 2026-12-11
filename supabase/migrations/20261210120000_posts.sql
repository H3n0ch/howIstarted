-- Published articles. One per application: the AI writes a draft from the answers,
-- the admin edits and publishes it. Run after 20261209130000_structured_fields.sql.
-- Safe to run twice. Like the other tables: RLS on, no policies, server-only access.

create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null unique references public.applications (id) on delete cascade,
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title text not null,
  excerpt text not null default '',
  body text not null default '',                 -- light markdown: "## ", "> ", "- ", blank lines
  status text not null default 'draft' check (status in ('draft', 'published')),
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists posts_published_idx on public.posts (status, published_at desc);

alter table public.posts enable row level security;

-- set_updated_at() comes from 20261209120000_story_flow.sql
create or replace trigger posts_set_updated_at
  before update on public.posts
  for each row execute function public.set_updated_at();
