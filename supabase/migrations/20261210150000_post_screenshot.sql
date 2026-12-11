-- Screenshot of the post, DM or email that got the founder's first customer.
-- Uploaded on the last step of the questionnaire into the private revenue-proofs bucket
-- (path <application_id>/post-<uuid>.<ext>), only the admin sees it via signed URLs.
-- Run after 20261210140000_story_images.sql. Safe to run twice.

alter table public.story_answers
  add column if not exists post_screenshot_path text;
