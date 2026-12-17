// The channel finder's logic, shared by server and browser: no database, no AI.
// It only sorts an idea into a product type. The ranking itself is counted from published stories.
import { AUDIENCES, CHANNELS, PRODUCT_TYPES, TIME_TO_FIRST_PAYMENT, daysShort } from "./taxonomy";

/** One published story. Only facts that are already public on the story page. */
export type ChannelStory = {
  slug: string;
  title: string;
  excerpt: string;
  product: string;
  type: string | null;
  channel: string;
  days: number | null;
};

export type ChannelRow = { channel: string; count: number; days: number | null; stories: ChannelStory[] };

/**
 * Off while there are few stories: the pages then say the data is still early instead of showing how many stories
 * are behind it. Set to true once the number is worth showing.
 */
export const SHOW_STORY_COUNTS: boolean = false;

/** Below this many stories of one product type the finder shows all products instead. */
export const TYPE_MIN_STORIES = 3;
/** From this many stories, and with a clear lead, the wording gets more confident. */
const CLEAR_MIN_STORIES = 10;
const CLEAR_MIN_LEAD = 2;

/** "Other" says nothing about a visitor's product, so it is not offered. Those stories count under "All products". */
export const FINDER_TYPES = PRODUCT_TYPES.filter((t) => t.value !== "other");

/** "X (Twitter)" → "X" */
export function channelName(value: string) {
  return (CHANNELS.find((c) => c.value === value)?.label ?? value).replace(/ \(.*\)$/, "");
}

/** Lower median, so the result is always one of the stored time ranges. */
function median(values: number[]) {
  if (values.length === 0) return null;
  return [...values].sort((a, b) => a - b)[Math.floor((values.length - 1) / 2)];
}

export function timeLabel(days: number | null) {
  if (days == null) return null;
  const range = TIME_TO_FIRST_PAYMENT.find((t) => t.value === String(days))?.label;
  return range ? range.toLowerCase() : `about ${daysShort(days).slice(1)}`;
}

/** Most first customers first, the faster channel first on a tie, "Other" always last. */
export function rankChannels(stories: ChannelStory[]): ChannelRow[] {
  const groups = new Map<string, ChannelStory[]>();
  for (const s of stories) groups.set(s.channel, [...(groups.get(s.channel) ?? []), s]);
  return [...groups]
    .map(([channel, list]) => ({
      channel,
      count: list.length,
      days: median(list.flatMap((s) => (s.days == null ? [] : [s.days]))),
      stories: list,
    }))
    .sort(
      (a, b) =>
        Number(a.channel === "other") - Number(b.channel === "other") ||
        b.count - a.count ||
        (a.days ?? 9999) - (b.days ?? 9999),
    );
}

function joinNames(names: string[]) {
  return names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}

/** The ranking in one sentence. Never claims more than the number of stories supports. */
export function verdict(rows: ChannelRow[]) {
  const named = rows.filter((r) => r.channel !== "other");
  const total = rows.reduce((sum, r) => sum + r.count, 0);
  if (named.length === 0) return "No channel to compare yet.";
  if (total === 1) {
    const source = `first customer came from ${channelName(named[0].channel)}.`;
    return SHOW_STORY_COUNTS ? `One story so far: the ${source}` : `No pattern yet. One founder's ${source}`;
  }
  const top = named[0].count;
  if (top === 1) return "No pattern yet: no channel has brought more than one first customer.";
  const leaders = named.filter((r) => r.count === top);
  if (leaders.length > 1) {
    return `No clear winner yet: ${joinNames(leaders.map((r) => channelName(r.channel)))} ${
      SHOW_STORY_COUNTS ? `brought ${top} first customers each` : "are level"
    }.`;
  }
  const isClear = total >= CLEAR_MIN_STORIES && top - (named[1]?.count ?? 0) >= CLEAR_MIN_LEAD;
  return `${isClear ? "Worked most often" : "Ahead so far"}: ${channelName(named[0].channel)}${
    SHOW_STORY_COUNTS ? `, with ${top} of ${total} first customers` : ""
  }.`;
}

// ---------- Reading an idea ----------

/** Unambiguous wherever they appear. */
const STRONG_TYPES: [string, RegExp][] = [
  ["extension", /\b(browser|chrome|firefox|safari|edge) (extension|plugin|add-?on)s?\b|\bextension\b/],
  ["mobile-app", /\b(iphone|ipad|ios|android|mobile|phone) (app|game)s?\b|\b(app|game)s? (for|on) (iphone|ios|android|mobile)\b|\bapp store\b/],
];

/** The last match before "for …" wins: "a newsletter tool for agencies" is a tool. */
const TYPE_WORDS: [string, RegExp][] = [
  ["saas", /\b(saas|web ?apps?|apps?|tools?|software|platforms?|dashboards?|generators?|builders?|trackers?|automations?|bots?|chatbots?|crm|api|plugins?|marketplaces?)\b/g],
  ["service", /\b(agency|agencies|services?|freelanc\w+|consult\w+|done[- ]for[- ]you|studio)\b/g],
  ["info-product", /\b(courses?|newsletters?|e-?books?|books?|guides?|templates?|coaching|workshops?|bootcamps?|memberships?|podcasts?)\b/g],
  ["physical-product", /\b(shops?|stores?|handmade|clothing|clothes|shirts?|jewel\w+|candles?|prints?|posters?|merch|coffee|food|furniture|physical products?)\b/g],
];

export function guessProductType(idea: string): string | null {
  const text = idea.toLowerCase();
  const strong = STRONG_TYPES.find(([, re]) => re.test(text));
  if (strong) return strong[0];
  const what = text.split(/\b(?:for|that|which|to help|helping)\b/)[0];
  for (const part of [what, text]) {
    const hits = TYPE_WORDS.flatMap(([type, re]) => [...part.matchAll(re)].map((m) => ({ type, at: m.index })));
    if (hits.length) return hits.sort((a, b) => b.at - a.at)[0].type;
  }
  return null;
}

/** "myproduct.com" or a pasted link instead of a description. */
export function isWebAddress(idea: string) {
  return /^(https?:\/\/\S+|[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}(\/\S*)?)$/i.test(idea.trim());
}

const AUDIENCE_WORDS: Record<(typeof AUDIENCES)[number]["value"], RegExp | null> = {
  creators: /\b(creators?|youtubers?|influencers?|streamers?|podcasters?)\b/,
  freelancers: /\b(freelancers?|solopreneurs?|self-employed)\b/,
  agencies: /\b(agency|agencies)\b/,
  "small-business": /\b(small business\w*|local business\w*|restaurants?|salons?|barbers?|plumbers?|caf[eé]s?)\b/,
  ecommerce: /\b(e-?commerce|shopify|online shops?|online stores?|etsy|amazon sellers?)\b/,
  "real-estate": /\b(real estate|realtors?|landlords?|property)\b/,
  developers: /\b(developers?|devs|programmers?|engineers?|coders?)\b/,
  marketers: /\b(marketers?|marketing|sales|seo|leads?)\b/,
  coaches: /\b(coach(es)?|consultants?|therapists?)\b/,
  education: /\b(students?|teachers?|schools?|learners?|learning|tutors?)\b/,
  "health-fitness": /\b(fitness|gym|workouts?|health|runners?|yoga|diet|nutrition)\b/,
  consumers: null,
  other: null,
};

function audiencesIn(text: string) {
  return AUDIENCES.map((a) => a.value).filter((a) => AUDIENCE_WORDS[a]?.test(text));
}

const COMMON_WORDS = new Set(
  "about after again also apps because been built business customer does first from have help helps into just make making many month more need online people product really started that their them there they this tool using want what when where which with without would your".split(" "),
);

/** Cut to six letters, so "invoicing" finds "invoice". */
function wordsIn(text: string) {
  const words = (text.match(/[a-z]{4,}/g) ?? []).map((w) => w.replace(/s$/, ""));
  return new Set(words.filter((w) => !COMMON_WORDS.has(w) && !COMMON_WORDS.has(`${w}s`)).map((w) => w.slice(0, 6)));
}

/** Stories closest to the idea: same audience counts most, then the product type, then shared words. */
export function similarStories(idea: string, type: string | null, stories: ChannelStory[], max = 3) {
  const text = idea.toLowerCase();
  const audiences = audiencesIn(text);
  const words = wordsIn(text);
  return stories
    .map((story) => {
      const about = `${story.product} ${story.title} ${story.excerpt}`.toLowerCase();
      const shared = [...wordsIn(about)].filter((w) => words.has(w)).length;
      const sameAudience = audiencesIn(about).some((a) => audiences.includes(a));
      return { story, score: (sameAudience ? 4 : 0) + (type && story.type === type ? 3 : 0) + Math.min(shared, 3) };
    })
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, max)
    .map((s) => s.story);
}
