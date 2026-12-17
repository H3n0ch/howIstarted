-- Proof of opt-in: what the person agreed to, from which IP, and from which IP the confirmation link was clicked.
-- Keep these rows: they are the evidence if anyone ever says they never signed up.
alter table public.subscribers
  add column if not exists consent_text text,
  add column if not exists signup_ip text,
  add column if not exists confirm_ip text;
