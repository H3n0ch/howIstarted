-- story_facts: one row per application with every filterable fact as a named, typed column.
-- The apply form writes real columns, the questionnaire writes story_answers.answers (jsonb,
-- keyed by question id). This view puts both side by side, so filters, SEO pages and data
-- exports never need to know that "q28" is the first price.
-- Slugs come from app/lib/taxonomy.ts, question ids from app/story/questions.ts.
-- Run after 20261211120000_follow_up_round.sql. Safe to run twice.

create or replace view public.story_facts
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
  coalesce(string_to_array(nullif(q.failed_channels, ''), ','), '{}') as failed_channels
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
    s.answers ->> 'q48' as failed_channels
) q;

-- Server-only, like the tables underneath.
revoke all on public.story_facts from anon, authenticated;
grant select on public.story_facts to service_role;

-- Filters on the questionnaire facts.
create index if not exists story_answers_niche_idx on public.story_answers ((answers ->> 'q37'));
create index if not exists story_answers_tactic_idx on public.story_answers ((answers ->> 'q36'));
create index if not exists story_answers_pricing_idx on public.story_answers ((answers ->> 'q41'));
