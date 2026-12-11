-- Interview guide written by Claude from the founder's answers: 10 to 12 questions for the
-- live video interview, in story order. Admin only, never shown publicly.
-- Run after 20261210150000_post_screenshot.sql. Safe to run twice.

alter table public.story_answers
  add column if not exists interview_guide text[],
  add column if not exists interview_guide_at timestamptz;
