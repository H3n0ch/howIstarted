-- Extra material the admin pastes when the questionnaire answers are too thin: later answers from
-- the founder (email, chat, voice note) or an interview transcript. Goes into the next article
-- draft, never shown publicly as it is.
-- Run after 20261211130000_story_facts_view.sql. Safe to run twice.

alter table public.story_answers
  add column if not exists extra_material text;
