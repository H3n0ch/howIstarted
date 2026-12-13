-- Pictures founders add for single sections of their article, as a list of
-- {"section": "build", "path": "<application id>/section-<uuid>.png", "caption": "..."}.
-- The files are in the public story-images bucket. Until this has run, the form shows an error when a
-- picture is added; everything else keeps working. Safe to run twice.

alter table public.story_answers
  add column if not exists section_images jsonb not null default '[]'::jsonb;
