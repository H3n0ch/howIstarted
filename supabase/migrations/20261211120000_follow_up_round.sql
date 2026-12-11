-- Follow-up round: the admin sends the AI's follow-up questions to the founder, who answers
-- them on their story link. The answers go into the next article draft.
-- follow_up_answers: [{ "question": "...", "answer": "..." }], answer empty until answered.
-- Run after 20261210160000_interview_guide.sql. Safe to run twice.

alter table public.story_answers
  add column if not exists follow_up_answers jsonb not null default '[]'::jsonb,
  add column if not exists follow_ups_sent_at timestamptz,
  add column if not exists follow_ups_answered_at timestamptz;
