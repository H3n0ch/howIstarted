-- Founder photo, product image and an optional YouTube video per story.
-- Run after 20261210130000_post_follow_ups.sql. Safe to run twice.

-- 1. Public bucket for the images shown on published stories (5 MB, PNG/JPEG/WebP).
-- Public means readable by URL; paths are <application_id>/<random uuid>.<ext> and only
-- linked from published pages. Nobody can write: storage.objects has RLS on and we add no
-- policies, so uploads only work through signed URLs the server hands out.
-- The revenue screenshots stay in the private revenue-proofs bucket.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'story-images',
  'story-images',
  true,
  5242880,
  array['image/png', 'image/jpeg', 'image/webp']
)
on conflict (id) do update
  set public = true,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- 2. Paths inside story-images. On story_answers because the founder uploads them
-- in the questionnaire, before any post exists. The admin can replace or remove them.
alter table public.story_answers
  add column if not exists founder_photo_path text,
  add column if not exists product_image_path text;

-- 3. The video interview, set by the admin. Only the 11-character YouTube id is stored,
-- never a URL, so nothing arbitrary can end up in the embed.
alter table public.posts
  add column if not exists youtube_id text;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'posts_youtube_id_check') then
    alter table public.posts
      add constraint posts_youtube_id_check check (youtube_id ~ '^[A-Za-z0-9_-]{11}$');
  end if;
end $$;
