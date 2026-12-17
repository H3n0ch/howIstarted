import "server-only";
import { channelName, timeLabel } from "./channel-ranking";
import { firstCustomerQuote, getCardFacts, getPublishedPosts, parseBody, TACTIC_FACT, type PublicPost } from "./posts";
import { CHANNELS, labelOf, PRODUCT_TYPES, TOOLS } from "./taxonomy";

// The pages at /first-customer/<channel>, /ideas/<product type> and /tools/<tool>. This file alone decides which
// of them are live: the pages themselves, the links on stories and hubs, the channel finder and the sitemap all ask here.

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

// ---------- Idea pages (/ideas/<product type>) and tool pages (/tools/<tool>) ----------
// Same rule as the channel pages, minus the quotes: live (indexed, linked, in the sitemap) from this many stories.
// Before that a page can be opened but carries noindex; without any story it is a 404.

const FACET_MIN_STORIES = 3;

export type FacetKind = "type" | "tool";

/** "Other" and "Other no-code" say nothing anyone would search for, so they get no page. */
export const HUB_TYPES: string[] = PRODUCT_TYPES.map((t) => t.value).filter((v) => v !== "other");
export const HUB_TOOLS: string[] = TOOLS.map((t) => t.value).filter((v) => v !== "no-code");

/** Reads as "<name> ideas that make money". */
const TYPE_NAMES: Record<string, string> = {
  saas: "SaaS",
  extension: "Browser extension",
  "mobile-app": "Mobile app",
  service: "Service and agency",
  "info-product": "Course and newsletter",
  "physical-product": "Online shop",
};

export const facetName = (kind: FacetKind, value: string) =>
  kind === "type" ? (TYPE_NAMES[value] ?? labelOf(PRODUCT_TYPES, value) ?? value) : (labelOf(TOOLS, value) ?? value);

export const facetPath = (kind: FacetKind, value: string) => (kind === "type" ? `/ideas/${value}` : `/tools/${value}`);

export type FacetHub = Omit<Hub, "channel"> & { kind: FacetKind; value: string };

const inFacet = (kind: FacetKind, value: string) => (p: PublicPost) =>
  kind === "type" ? p.product_type === value : p.tools.includes(value);

function buildFacet(kind: FacetKind, value: string, all: PublicPost[]): FacetHub {
  const posts = all.filter(inFacet(kind, value));
  const quotes = posts.flatMap((post) => {
    const text = firstCustomerQuote(parseBody(post.body));
    return text ? [{ post, text }] : [];
  });
  return {
    kind,
    value,
    name: facetName(kind, value),
    path: facetPath(kind, value),
    live: posts.length >= FACET_MIN_STORIES,
    posts,
    quotes,
    time: usualTime(posts),
    updatedAt: posts[0]?.published_at ?? null,
  };
}

const facetValues = (kind: FacetKind) => (kind === "type" ? HUB_TYPES : HUB_TOOLS);

/** Null for an unknown value and for one without any story. */
export async function getFacetHub(kind: FacetKind, value: string): Promise<FacetHub | null> {
  if (!facetValues(kind).includes(value)) return null;
  const hub = buildFacet(kind, value, await getPublishedPosts());
  return hub.posts.length > 0 ? hub : null;
}

/** Only used for links and the sitemap, so never fatal. */
export async function getLiveFacetHubs(kind: FacetKind): Promise<FacetHub[]> {
  try {
    const posts = await getPublishedPosts();
    return facetValues(kind).map((v) => buildFacet(kind, v, posts)).filter((h) => h.live);
  } catch (e) {
    console.error("[hubs] facet lookup failed (non-fatal):", e);
    return [];
  }
}

/** Every live page of every kind, so a story or a hub can link to the ones that fit it. */
export async function getLiveLinks() {
  const [channels, types, tools] = await Promise.all([getLiveHubs(), getLiveFacetHubs("type"), getLiveFacetHubs("tool")]);
  return {
    channel: new Map(channels.map((h) => [h.channel, h])),
    type: new Map(types.map((h) => [h.value, h])),
    tool: new Map(tools.map((h) => [h.value, h])),
  };
}
export type LiveLinks = Awaited<ReturnType<typeof getLiveLinks>>;

/** The values that come up in these stories, the most common first. */
export function mostCommon(values: (string | null | undefined)[]) {
  const counts = new Map<string, number>();
  for (const v of values) if (v && v !== "other") counts.set(v, (counts.get(v) ?? 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1]).map(([v, n]) => ({ value: v, count: n }));
}
