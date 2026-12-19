-- Paid ads (questions q79 and q80) as columns in story_facts. The other columns are
-- unchanged. Run after 20261218120000_video_answers.sql. Safe to run twice.
--
-- For a later paid database: only rows with consent_publish = true, and mrr_usd only where
-- revenue_public = true. Stories completed before this migration's date agreed to an older consent
-- text that did not name the paid database (compare questionnaire_completed_at).

begin;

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
  nullif(q.first_step, '') as first_customer_step,  -- one sentence, free text (q78)
  app.days_to_first_customer,                       -- midpoint of TIME_TO_FIRST_PAYMENT
  case when q.followers ~ '^\d+$' then q.followers::integer end as followers_at_first_post,
  case when q.spend ~ '^\d+(\.\d+)?$' then q.spend::numeric end as spend_before_first_usd,

  -- Revenue and price
  app.revenue_monthly_usd as mrr_usd,
  app.revenue_public,
  case when q.first_price ~ '^\d+(\.\d+)?$' then q.first_price::numeric end as first_price_usd,
  -- Stories without q43 (today's price) fall back to the first price.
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

  -- Costs
  case when q.running_costs ~ '^\d+(\.\d+)?$' then q.running_costs::numeric end as running_costs_usd, -- per month (q71)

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

  -- Paid ads
  coalesce(string_to_array(nullif(q.ad_platforms, ''), ','), '{}') as ad_platforms, -- AD_PLATFORMS (q79)
  nullif(q.ad_format, '') as ad_format,             -- AD_FORMATS (q80)

  -- Video
  coalesce(string_to_array(nullif(q.video_formats, ''), ','), '{}') as video_formats, -- VIDEO_FORMATS (q75)
  nullif(q.video_result, '') as video_result,       -- VIDEO_RESULTS (q76)
  nullif(q.video_url, '') as video_url,             -- q77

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
    s.answers ->> 'q69' as workplace,
    s.answers ->> 'q71' as running_costs,
    s.answers ->> 'q75' as video_formats,
    s.answers ->> 'q76' as video_result,
    s.answers ->> 'q77' as video_url,
    s.answers ->> 'q78' as first_step,
    s.answers ->> 'q79' as ad_platforms,
    s.answers ->> 'q80' as ad_format
) q;

-- Server-only, like the tables underneath.
revoke all on public.story_facts from anon, authenticated;
grant select on public.story_facts to service_role;

commit;
