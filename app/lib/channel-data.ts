import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { parseList, parseMix, type MixEntry } from "../story/format";
import { channelName, SHOW_STORY_COUNTS, type ChannelStory } from "./channel-ranking";
import { POSTS_TAG } from "./posts";
import { getAdminClient, isSupabaseConfigured } from "./supabase";
import { FIRST_CUSTOMER_TACTICS, labelOf, NONE } from "./taxonomy";

/** One bar: `value` is a percentage, `note` the number shown next to it. */
export type Bar = { label: string; value: number; note: string };
type Total = { founders: number; bars: Bar[] } | null;
export type ChannelData = { stories: ChannelStory[]; totals: { tactics: Total; today: Total; failed: Total } };

/** Questionnaire answers are only shown as totals, and only from this many founders, so nobody can be picked out. */
const TOTALS_MIN_FOUNDERS = 3;
const MAX_BARS = 5;

type AnswerRow = { consent_publish: boolean | null; mix: string | null; tactic: string | null; failed: string | null };
type Row = {
  slug: string;
  title: string;
  excerpt: string;
  applications: {
    product_name: string;
    product_type: string | null;
    first_customer_channel: string | null;
    days_to_first_customer: number | null;
    story_answers: AnswerRow | AnswerRow[] | null;
  } | null;
};

const NOTHING: ChannelData = { stories: [], totals: { tactics: null, today: null, failed: null } };

/** How many founders picked each value. */
function countBars(lists: string[][], label: (v: string) => string): Total {
  if (lists.length < TOTALS_MIN_FOUNDERS) return null;
  const counts = new Map<string, number>();
  for (const v of lists.flatMap((l) => [...new Set(l)])) counts.set(v, (counts.get(v) ?? 0) + 1);
  const bars = [...counts]
    .sort((a, b) => b[1] - a[1])
    .slice(0, MAX_BARS)
    .map(([v, n]) => ({ label: label(v), value: (n / lists.length) * 100, note: SHOW_STORY_COUNTS ? `${n} of ${lists.length}` : "" }));
  return bars.length ? { founders: lists.length, bars } : null;
}

/** Average share per channel. Every founder counts the same; shares that don't add up to 100 are scaled. */
function shareBars(mixes: MixEntry[][]): Total {
  if (mixes.length < TOTALS_MIN_FOUNDERS) return null;
  const sums = new Map<string, number>();
  for (const mix of mixes) {
    const total = mix.reduce((sum, e) => sum + e.share, 0);
    for (const e of mix) sums.set(e.value, (sums.get(e.value) ?? 0) + (e.share / total) * 100);
  }
  const bars = [...sums]
    .map(([v, sum]) => ({ label: channelName(v), value: sum / mixes.length }))
    .sort((a, b) => b.value - a.value)
    .slice(0, MAX_BARS)
    .filter((b) => b.value >= 1)
    .map((b) => ({ ...b, note: `${Math.round(b.value)}%` }));
  return { founders: mixes.length, bars };
}

/** Published stories only. Never fatal: without data the pages show their empty state. */
export async function getChannelData(): Promise<ChannelData> {
  "use cache";
  cacheTag(POSTS_TAG);
  cacheLife("hours");
  if (!isSupabaseConfigured()) return NOTHING;
  const { data, error } = await getAdminClient()
    .from("posts")
    .select(
      "slug, title, excerpt, applications(product_name, product_type, first_customer_channel, days_to_first_customer, story_answers(consent_publish, mix:answers->>q30, tactic:answers->>q36, failed:answers->>q48))",
    )
    .eq("status", "published")
    .order("published_at", { ascending: false })
    .limit(1000);
  if (error) {
    console.error("[channels] lookup failed (non-fatal):", error.message);
    return NOTHING;
  }

  const rows = data as unknown as Row[];
  const stories = rows.flatMap(({ slug, title, excerpt, applications: a }) =>
    a?.first_customer_channel
      ? [{ slug, title, excerpt, product: a.product_name, type: a.product_type, channel: a.first_customer_channel, days: a.days_to_first_customer }]
      : [],
  );
  const answers = rows
    .map((r) => r.applications?.story_answers)
    .map((s) => (Array.isArray(s) ? s[0] : s))
    .filter((s): s is AnswerRow => Boolean(s?.consent_publish));

  return {
    stories,
    totals: {
      tactics: countBars(
        answers.flatMap((s) => (s.tactic ? [[s.tactic]] : [])),
        (v) => labelOf(FIRST_CUSTOMER_TACTICS, v) ?? v,
      ),
      today: shareBars(answers.map((s) => parseMix(s.mix).filter((e) => e.share > 0)).filter((m) => m.length > 0)),
      // "None" counts as an answer, but is not a channel.
      failed: countBars(
        answers.filter((s) => s.failed).map((s) => parseList(s.failed).filter((v) => v !== NONE)),
        channelName,
      ),
    },
  };
}
