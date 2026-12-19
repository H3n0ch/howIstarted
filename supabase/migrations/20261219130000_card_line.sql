-- The big line on a story's card on the home page board, written by the admin in /admin/board.
-- Null: automatic (revenue, fast start or strongest fact, plus the channel). Until this has run, every card stays automatic.
-- Run after 20261219120000_board_slots.sql. Safe to run twice.

alter table public.posts add column if not exists card_line text;
