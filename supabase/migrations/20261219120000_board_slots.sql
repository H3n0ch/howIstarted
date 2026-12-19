-- What the admin pinned to a fixed place on the home page board (/admin/board). Places without a row
-- fill themselves. Until this has run, the board simply stays automatic.
-- Run after 20261218120000_video_answers.sql. Safe to run twice.
-- Like the other tables: RLS on, no policies, server-only access.

create table if not exists public.board_slots (
  slot smallint primary key check (slot between 1 and 10),
  kind text not null check (kind in ('story', 'video')),
  -- The pinned story, or for a video the story it opens (null: the story list).
  post_id uuid references public.posts (id) on delete set null,
  video_path text,
  title text,
  label text,
  updated_at timestamptz not null default now(),
  constraint board_slots_video_check check (kind <> 'video' or (video_path is not null and title is not null))
);

-- A story hangs on one place only.
create unique index if not exists board_slots_story_idx on public.board_slots (post_id) where kind = 'story';

alter table public.board_slots enable row level security;

-- set_updated_at() comes from 20261209120000_story_flow.sql
create or replace trigger board_slots_set_updated_at
  before update on public.board_slots
  for each row execute function public.set_updated_at();

-- Public bucket for the short clips (10 MB, MP4). Readable by URL; uploads only work through
-- signed URLs the server hands out, because storage.objects has RLS on and we add no policies.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('board-videos', 'board-videos', true, 10485760, array['video/mp4'])
on conflict (id) do update
  set public = true,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;
