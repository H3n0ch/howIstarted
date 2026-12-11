-- Questions the AI suggests asking the founder before publishing (the "how exactly" gaps).
-- Admin only, never shown publicly. Run after 20261210120000_posts.sql. Safe to run twice.

alter table public.posts
  add column if not exists follow_ups text[] not null default '{}';
