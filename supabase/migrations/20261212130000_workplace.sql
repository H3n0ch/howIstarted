-- Where the founder works: an optional photo for the start of the article, and the workplace
-- (question q69) as a filterable column in story_facts.
-- Run after 20261212120000_extra_material.sql and before deploying the code that reads the photo:
-- the public story pages select this column. Safe to run twice.

begin;

-- 1. Path inside the public story-images bucket, like the founder photo.
alter table public.story_answers
  add column if not exists workspace_photo_path text;

-- 2. story_facts with the workplace as a new column. Dropped first, because "create or replace"
-- fails when the live view still has a column that is gone here (first_payment_method, from the
-- retired question q29). A view holds no data: the q29 answers stay in story_answers.
drop view if exists public.story_facts;
create view public.story_facts
with (security_invoker = true) -- respect RLS: never readable through the anon key
as
select
  app.id as application_id,
  app.product_name,
  app.status,
  app.created_at,
  app.questionnaire_completed_at,
  coalesce(s.consent_publish, false) as consent_publish,

  -- First customers
  app.first_customer_channel,                       -- CHANNELS
  q.tactic as first_customer_tactic,                -- FIRST_CUSTOMER_TACTICS (q36)
  app.days_to_first_customer,                       -- midpoint of TIME_TO_FIRST_PAYMENT
  case when q.followers ~ '^\d+$' then q.followers::integer end as followers_at_first_post,
  case when q.spend ~ '^\d+(\.\d+)?$' then q.spend::numeric end as spend_before_first_usd,

  -- Revenue and price
  app.revenue_monthly_usd as mrr_usd,
  app.revenue_public,
  case when q.first_price ~ '^\d+(\.\d+)?$' then q.first_price::numeric end as first_price_usd,
  -- q43 is skipped when the price never changed, so today's price falls back to the first one.
  case
    when q.current_price ~ '^\d+(\.\d+)?$' then q.current_price::numeric
    when q.first_price ~ '^\d+(\.\d+)?$' then q.first_price::numeric
  end as price_usd,
  q.pricing_model,                                  -- PRICING_MODELS (q41)
  q.trial_model,                                    -- TRIAL_MODELS (q42)
  case when q.customers ~ '^\d+$' then q.customers::integer end as paying_customers,

  -- Niche
  q.audience as niche,                              -- AUDIENCES (q37)
  app.product_type,                                 -- PRODUCT_TYPES
  q.customer_type,                                  -- CUSTOMER_TYPES (q40)

  -- Build
  app.tools,                                        -- TOOLS
  q.coding_background,                              -- CODING_BACKGROUNDS (q38)
  q.commitment,                                     -- COMMITMENTS (q45)
  q.team,                                           -- TEAM_SETUPS (q46)
  app.started_month,

  -- Channels today: "reddit:60,seo:40" as {"reddit": 60, "seo": 40}
  coalesce(
    (
      select jsonb_object_agg(split_part(part, ':', 1), split_part(part, ':', 2)::integer)
      from unnest(string_to_array(q.channel_mix, ',')) as part
      where part ~ '^[a-z0-9-]+:\d{1,3}$'
    ),
    '{}'::jsonb
  ) as channel_mix,
  coalesce(string_to_array(nullif(q.failed_channels, ''), ','), '{}') as failed_channels,

  -- Where they work
  q.workplace                                       -- WORKPLACES (q69)
from public.applications app
left join public.story_answers s on s.application_id = app.id
cross join lateral (
  select
    s.answers ->> 'q28' as first_price,
    s.answers ->> 'q30' as channel_mix,
    s.answers ->> 'q36' as tactic,
    s.answers ->> 'q37' as audience,
    s.answers ->> 'q38' as coding_background,
    s.answers ->> 'q39' as followers,
    s.answers ->> 'q40' as customer_type,
    s.answers ->> 'q41' as pricing_model,
    s.answers ->> 'q42' as trial_model,
    s.answers ->> 'q43' as current_price,
    s.answers ->> 'q44' as customers,
    s.answers ->> 'q45' as commitment,
    s.answers ->> 'q46' as team,
    s.answers ->> 'q47' as spend,
    s.answers ->> 'q48' as failed_channels,
    s.answers ->> 'q69' as workplace
) q;

-- Server-only, like the tables underneath.
revoke all on public.story_facts from anon, authenticated;
grant select on public.story_facts to service_role;

commit;
