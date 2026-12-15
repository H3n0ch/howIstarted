import "server-only";
import { channelName, timeLabel } from "./channel-ranking";
import { firstCustomerQuote, getCardFacts, getPublishedPosts, parseBody, TACTIC_FACT, type PublicPost } from "./posts";
import { CHANNELS } from "./taxonomy";

// The pages at /first-customer/<channel>. This file alone decides which of them are live: the page itself,
// the links on stories and in the channel finder, and the sitemap all ask here.

/** A page is live (indexed and linked) once it has this many stories and this many quotes from them. */
const HUB_MIN_STORIES = 3;
const HUB_MIN_QUOTES = 2;

/** "Other" says nothing anyone would search for, so it gets no page. */
export const HUB_CHANNELS: string[] = CHANNELS.map((c) => c.value).filter((v) => v !== "other");

/** Where the channel's label doesn't read well in a sentence. */
const NAMES: Record<string, string> = {
  "cold-dm": "cold DMs and emails",
  seo: "SEO",
  "ai-search": "ChatGPT and AI search",
  communities: "online communities",
  "friends-network": "friends and their network",
  "paid-ads": "paid ads",
};

/** Fits after "from": "Reddit", "cold DMs and emails". */
export const hubName = (channel: string) => NAMES[channel] ?? channelName(channel);

export const hubPath = (channel: string) => `/first-customer/${channel}`;

export type Hub = {
  channel: string;
  name: string;
  path: string;
  live: boolean;
  /** Newest first. */
  posts: PublicPost[];
  quotes: { post: PublicPost; text: string }[];
  /** Time to the first payment, e.g. "1 to 4 weeks". Null unless more than half of the founders share it. */
  time: string | null;
  /** When the newest story went online. */
  updatedAt: string | null;
};

/** The page says "usually", so this only returns what more than half of the founders answered. */
function usualTime(posts: PublicPost[]) {
  const days = posts.flatMap((p) => (p.days_to_first_customer == null ? [] : [p.days_to_first_customer]));
  const usual = days.find((d) => days.filter((x) => x === d).length > days.length / 2);
  return timeLabel(usual ?? null);
}

function buildHub(channel: string, all: PublicPost[]): Hub {
  const posts = all.filter((p) => p.channel === channel);
  const quotes = posts.flatMap((post) => {
    const text = firstCustomerQuote(parseBody(post.body));
    return text ? [{ post, text }] : [];
  });
  return {
    channel,
    name: hubName(channel),
    path: hubPath(channel),
    live: posts.length >= HUB_MIN_STORIES && quotes.length >= HUB_MIN_QUOTES,
    posts,
    quotes,
    time: usualTime(posts),
    updatedAt: posts[0]?.published_at ?? null,
  };
}

/** Null for an unknown channel and for one without any story. */
export async function getHub(channel: string): Promise<Hub | null> {
  if (!HUB_CHANNELS.includes(channel)) return null;
  const hub = buildHub(channel, await getPublishedPosts());
  return hub.posts.length > 0 ? hub : null;
}

/** Only used for links, so never fatal: without data there are simply none. */
export async function getLiveHubs(): Promise<Hub[]> {
  try {
    const posts = await getPublishedPosts();
    return HUB_CHANNELS.map((c) => buildHub(c, posts)).filter((h) => h.live);
  } catch (e) {
    console.error("[hubs] lookup failed (non-fatal):", e);
    return [];
  }
}

/** What got these founders their first customer, the most common answer first. One founder alone is no pattern, so it takes two. */
export async function getHubTactics(hub: Hub): Promise<string[]> {
  const counts = new Map<string, number>();
  for (const card of await Promise.all(hub.posts.map((p) => getCardFacts(p.slug)))) {
    const tactic = card.idea.find((f) => f.label === TACTIC_FACT)?.value;
    if (tactic) counts.set(tactic, (counts.get(tactic) ?? 0) + 1);
  }
  return [...counts].filter(([, n]) => n >= 2).sort((a, b) => b[1] - a[1]).map(([tactic]) => tactic);
}
