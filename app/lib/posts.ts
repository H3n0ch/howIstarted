import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { formatMoney, parseMix } from "../story/format";
import { channelName } from "./channel-ranking";
import type { SectionImage, ShownSectionImage } from "./section-images";
import { publicImageUrl, shownSectionImages } from "./story";
import { getAdminClient, isSupabaseConfigured } from "./supabase";
import { AUDIENCES, cardTime, COMMITMENTS, CUSTOMER_TYPES, FIRST_CUSTOMER_TACTICS, labelOf, PRICING_MODELS, PRODUCT_TYPES, TOOLS } from "./taxonomy";

/** Every public read is tagged with this; admin actions call updateTag(POSTS_TAG) after a change. */
export const POSTS_TAG = "posts";

export const POST_STATUSES = ["draft", "published"] as const;
export type PostStatus = (typeof POST_STATUSES)[number];

export type Post = {
  id: string;
  application_id: string;
  slug: string;
  title: string;
  excerpt: string;
  body: string;
  status: PostStatus;
  /** Admin only: questions to send the founder before publishing. */
  follow_ups: string[] | null;
  /** 11-character YouTube video id of the interview, if there is one. */
  youtube_id: string | null;
  published_at: string | null;
  created_at: string;
  updated_at: string;
};

/** What the public pages show about the founder. Revenue only when they allowed it. */
export type PublicPost = Pick<Post, "slug" | "title" | "excerpt" | "body" | "published_at" | "youtube_id"> & {
  founder: string;
  /** Full public URLs, or null when none was uploaded. */
  founder_photo: string | null;
  workspace_photo: string | null;
  product_image: string | null;
  social: string | null;
  product_name: string;
  product_url: string;
  revenue_monthly_usd: number | null;
  channel: string | null;
  days_to_first_customer: number | null;
  /** Slugs from taxonomy.ts. */
  product_type: string | null;
  tools: string[];
  /** The founder's strongest fact for a card without a revenue. Only set by getPublishedPosts. */
  card_fact: CardLead | null;
};

/** A value in large type and a label in small type. */
export type CardLead = { value: string; label: string };

/**
 * From this monthly revenue on, a story counts as "making a living" and its number leads the cards. Below it the
 * cards show the time to the first customer instead; the real number stays in the article.
 */
export const LIVING_REVENUE_USD = 1000;

/** The revenue a card may show in big type: null when it is private or below LIVING_REVENUE_USD. */
export function cardRevenue(post: PublicPost): number | null {
  return post.revenue_monthly_usd != null && post.revenue_monthly_usd >= LIVING_REVENUE_USD ? post.revenue_monthly_usd : null;
}

/** From this many days to the first customer on, a card prefers another fact over the time. */
const SLOW_START_DAYS = 90;

const hasFastStart = (post: PublicPost) => post.days_to_first_customer != null && post.days_to_first_customer < SLOW_START_DAYS;

/** What leads a card that shows no revenue: a fast start, else the founder's strongest fact, else the plain time. */
export function cardLead(post: PublicPost, timeLabel?: string): CardLead | null {
  if (cardRevenue(post) != null) return null;
  if (post.card_fact && !hasFastStart(post)) return post.card_fact;
  return post.days_to_first_customer != null ? cardTime(post.days_to_first_customer, timeLabel) : null;
}

/** Stories at living level first, newest first inside each group (input is already newest first). */
export function byLiving(posts: PublicPost[]): PublicPost[] {
  return [...posts.filter((p) => cardRevenue(p) != null), ...posts.filter((p) => cardRevenue(p) == null)];
}

/** Order for the board: the newest story first, whatever it earns, then living stories before the others. */
export function forBoard(posts: PublicPost[]): PublicPost[] {
  return [...posts.slice(0, 1), ...byLiving(posts.slice(1))];
}

type ImagePaths = {
  founder_photo_path: string | null;
  workspace_photo_path: string | null;
  product_image_path: string | null;
};

type FactAnswers = { consent_publish: boolean | null } & Record<"coding" | "spent" | "time" | "team", string | null>;
type AnswersRow = ImagePaths & FactAnswers;

type PublicRow = Pick<Post, "slug" | "title" | "excerpt" | "body" | "published_at" | "youtube_id"> & {
  applications: {
    name: string;
    social_handle: string | null;
    product_name: string;
    product_url: string;
    revenue_monthly_usd: number | null;
    revenue_public: boolean;
    first_customer_channel: string | null;
    days_to_first_customer: number | null;
    product_type: string | null;
    tools: string[] | null;
    story_answers: AnswersRow | AnswersRow[] | null;
  } | null;
};

const PUBLIC_SELECT =
  "slug, title, excerpt, body, published_at, youtube_id, applications(name, social_handle, product_name, product_url, revenue_monthly_usd, revenue_public, first_customer_channel, days_to_first_customer, product_type, tools, story_answers(founder_photo_path, workspace_photo_path, product_image_path, consent_publish, coding:answers->>q38, spent:answers->>q47, time:answers->>q45, team:answers->>q46))";

function toPublic(row: PublicRow): PublicPost | null {
  const a = row.applications;
  if (!a) return null;
  // A 1:1 embed comes back as an object, but be safe if it is ever an array.
  const images = Array.isArray(a.story_answers) ? a.story_answers[0] : a.story_answers;
  return {
    slug: row.slug,
    title: row.title,
    excerpt: row.excerpt,
    body: row.body,
    published_at: row.published_at,
    youtube_id: row.youtube_id,
    founder: a.name,
    founder_photo: publicImageUrl(images?.founder_photo_path),
    workspace_photo: publicImageUrl(images?.workspace_photo_path),
    product_image: publicImageUrl(images?.product_image_path),
    social: a.social_handle,
    product_name: a.product_name,
    product_url: a.product_url,
    revenue_monthly_usd: a.revenue_public ? a.revenue_monthly_usd : null,
    channel: a.first_customer_channel,
    days_to_first_customer: a.days_to_first_customer,
    product_type: a.product_type,
    tools: a.tools ?? [],
    card_fact: null,
  };
}

/** Up to this much spent before the first customer, the small budget is worth a card. */
const SMALL_BUDGET_USD = 200;

type CardFactKind = "coding" | "spent" | "time" | "team";

/** The facts from the click answers that fit a card, strongest first. Empty without consent to publish. */
function cardFactOptions(row: PublicRow): (CardLead & { kind: CardFactKind })[] {
  const answers = row.applications?.story_answers;
  const a = Array.isArray(answers) ? answers[0] : answers;
  if (!a?.consent_publish) return [];
  const options: (CardLead & { kind: CardFactKind })[] = [];
  if (a.coding === "no-code") options.push({ kind: "coding", value: "No code", label: "before this" });
  if (a.spent && Number(a.spent) >= 0 && Number(a.spent) <= SMALL_BUDGET_USD) {
    options.push({ kind: "spent", value: formatMoney(a.spent), label: "to get started" });
  }
  if (a.time === "side-project") options.push({ kind: "time", value: "Side project", label: "not full-time" });
  if (a.team === "solo") options.push({ kind: "team", value: "Solo", label: "built by one person" });
  return options;
}

/**
 * Public posts with their card facts. Each story gets the fitting fact used least so far, so the cards differ.
 * Counted from the oldest story on (rows come newest first), so a new story never changes the cards before it.
 */
function withCardFacts(rows: PublicRow[]): PublicPost[] {
  const used: Record<CardFactKind, number> = { coding: 0, spent: 0, time: 0, team: 0 };
  const posts: PublicPost[] = [];
  for (const row of [...rows].reverse()) {
    const post = toPublic(row);
    if (!post) continue;
    posts.push(post);
    // These cards show the revenue or the fast start instead.
    if (cardRevenue(post) != null || hasFastStart(post)) continue;
    const options = cardFactOptions(row);
    if (options.length === 0) continue;
    const { kind, value, label } = options.reduce((best, o) => (used[o.kind] < used[best.kind] ? o : best));
    used[kind] += 1;
    post.card_fact = { value, label };
  }
  return posts.reverse();
}

export async function getPublishedPosts(): Promise<PublicPost[]> {
  "use cache";
  cacheTag(POSTS_TAG);
  cacheLife("hours");
  if (!isSupabaseConfigured()) return [];
  const { data, error } = await getAdminClient()
    .from("posts")
    .select(PUBLIC_SELECT)
    .eq("status", "published")
    .order("published_at", { ascending: false })
    .limit(200);
  if (error) throw new Error(`Posts lookup failed: ${error.message}`);
  return withCardFacts(data as unknown as PublicRow[]);
}

/**
 * The founder's pictures for single sections of one published article. Separate from PUBLIC_SELECT and never
 * fatal, so the story still shows when the column is missing (20261213130000_section_images.sql).
 */
export async function getSectionImages(slug: string): Promise<ShownSectionImage[]> {
  "use cache";
  cacheTag(POSTS_TAG);
  cacheLife("hours");
  if (!SLUG_RE.test(slug) || !isSupabaseConfigured()) return [];
  const { data, error } = await getAdminClient()
    .from("posts")
    .select("applications(story_answers(section_images))")
    .eq("slug", slug)
    .eq("status", "published")
    .maybeSingle();
  if (error) {
    console.error("[posts] section images lookup failed (non-fatal):", error.message);
    return [];
  }
  type Row = { section_images: SectionImage[] | null };
  const answers = (data as unknown as { applications: { story_answers: Row | Row[] | null } | null } | null)?.applications?.story_answers;
  return shownSectionImages((Array.isArray(answers) ? answers[0] : answers)?.section_images);
}

/** href: set by the story page when a live hub page fits the value. */
export type Fact = { label: string; value: string; href?: string };

export type CardFacts = { founders: number | null; business: Fact[]; idea: Fact[]; tools: string[]; costs: Fact[] };

// The click answers are worded as "I"; on the founder card they stand next to the founder's name instead.
const CODING_BEFORE: Record<string, string> = {
  developer: "Already a developer",
  "some-code": "Knew a little code",
  "no-code": "Had never coded",
};
/** Label of the fact that the channel pages (hubs.ts) count. */
export const TACTIC_FACT = "What got the first customer";
/** "A small team" doesn't say how many founders, so it has no number. */
const FOUNDERS: Record<string, number> = { solo: 1, "co-founder": 2 };
const TACTIC_WORDING: Record<string, string> = {
  "warm-network": "Asking friends and their own network",
  inbound: "Customers found it themselves",
};

/**
 * What the tabs of the founder card show, from the founder's click answers. The card is their space to show
 * what they do, so failed channels stay in the article. The number of customers is left out on purpose: next to
 * the price it would give away a revenue the founder keeps private. Never fatal: missing answers are just not shown.
 */
export async function getCardFacts(slug: string): Promise<CardFacts> {
  "use cache";
  cacheTag(POSTS_TAG);
  cacheLife("hours");
  const nothing: CardFacts = { founders: null, business: [], idea: [], tools: [], costs: [] };
  if (!SLUG_RE.test(slug) || !isSupabaseConfigured()) return nothing;
  const { data, error } = await getAdminClient()
    .from("posts")
    .select(
      "applications(tools, product_type, started_month, story_answers(consent_publish, audience:answers->>q37, coding:answers->>q38, tactic:answers->>q36, pricing:answers->>q41, price:answers->>q43, team:answers->>q46, payer:answers->>q40, time:answers->>q45, mix:answers->>q30, spent:answers->>q47, running:answers->>q71))",
    )
    .eq("slug", slug)
    .eq("status", "published")
    .maybeSingle();
  if (error) {
    console.error("[posts] card facts lookup failed (non-fatal):", error.message);
    return nothing;
  }
  type Row = { consent_publish: boolean | null } & Partial<
    Record<"audience" | "coding" | "tactic" | "pricing" | "price" | "team" | "payer" | "time" | "mix" | "spent" | "running", string | null>
  >;
  type App = { tools: string[] | null; product_type: string | null; started_month: string | null; story_answers: Row | Row[] | null };
  const app = (data as unknown as { applications: App | null } | null)?.applications;
  if (!app) return nothing;
  const row = Array.isArray(app.story_answers) ? app.story_answers[0] : app.story_answers;
  const a: Partial<Row> = row?.consent_publish ? row : {};
  // "Other" says nothing, so it is left out everywhere.
  const pick = (list: Parameters<typeof labelOf>[0], value: string | null | undefined) => (value && value !== "other" ? labelOf(list, value) : null);
  const facts = (list: { label: string; value: string | null | undefined }[]) => list.filter((f): f is Fact => Boolean(f.value));
  const pricing = pick(PRICING_MODELS, a.pricing);
  // The strongest three, without their shares.
  const channels = parseMix(a.mix)
    .filter((e) => e.share > 0 && e.value !== "other")
    .sort((x, y) => y.share - x.share)
    .slice(0, 3)
    .map((e) => channelName(e.value));
  return {
    founders: FOUNDERS[a.team ?? ""] ?? null,
    business: facts([
      { label: "Product", value: pick(PRODUCT_TYPES, app.product_type) },
      { label: "Made for", value: pick(AUDIENCES, a.audience) },
      {
        label: "Started",
        value: app.started_month && new Date(app.started_month).toLocaleDateString("en-US", { month: "long", year: "numeric", timeZone: "UTC" }),
      },
      { label: "Price", value: a.price ? [formatMoney(a.price), pricing?.toLowerCase()].filter(Boolean).join(", ") : pricing },
      { label: "Customers", value: pick(CUSTOMER_TYPES, a.payer) },
      { label: "Growth channels", value: channels.join(", ") },
      { label: "Starting costs", value: a.spent ? formatMoney(a.spent) : null },
      { label: "Time investment", value: pick(COMMITMENTS, a.time) },
    ]),
    idea: facts([
      { label: "Coding before this", value: CODING_BEFORE[a.coding ?? ""] },
      { label: TACTIC_FACT, value: a.tactic && (TACTIC_WORDING[a.tactic] ?? pick(FIRST_CUSTOMER_TACTICS, a.tactic)) },
    ]),
    tools: (app.tools ?? []).map((t) => labelOf(TOOLS, t) ?? t),
    costs: facts([
      { label: "Running costs a month", value: a.running ? formatMoney(a.running) : null },
    ]),
  };
}

/** Product name by story slug, for the breadcrumbs in the header. On every page, so never fatal. */
export async function getStoryNames(): Promise<Record<string, string>> {
  try {
    return Object.fromEntries((await getPublishedPosts()).map((p) => [p.slug, p.product_name]));
  } catch (e) {
    console.error("[posts] story names lookup failed (non-fatal):", e);
    return {};
  }
}

/** Minutes to read the article, at 220 words a minute. */
export function readingMinutes(body: string) {
  return Math.max(1, Math.round(body.split(/\s+/).filter(Boolean).length / 220));
}

export async function getPublishedPost(slug: string): Promise<PublicPost | null> {
  "use cache";
  cacheTag(POSTS_TAG);
  cacheLife("hours");
  if (!SLUG_RE.test(slug) || !isSupabaseConfigured()) return null;
  const { data, error } = await getAdminClient()
    .from("posts")
    .select(PUBLIC_SELECT)
    .eq("slug", slug)
    .eq("status", "published")
    .maybeSingle();
  if (error) throw new Error(`Post lookup failed: ${error.message}`);
  return data ? toPublic(data as unknown as PublicRow) : null;
}

/** Admin only, never cached: the draft for one application, if there is one. */
export async function getPostForApplication(applicationId: string): Promise<Post | null> {
  const { data, error } = await getAdminClient()
    .from("posts")
    .select("*")
    .eq("application_id", applicationId)
    .maybeSingle();
  if (error) throw new Error(`Post lookup failed: ${error.message}`);
  return (data as Post | null) ?? null;
}

export const SLUG_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/;

export const YOUTUBE_ID_RE = /^[A-Za-z0-9_-]{11}$/;

/**
 * The video id from whatever YouTube link gets pasted: watch?v=, youtu.be/, /shorts/, /embed/, /live/,
 * or a bare id. Null for anything else, so only a checked id ever reaches the embed.
 */
export function parseYouTubeId(input: string): string | null {
  const value = input.trim();
  if (YOUTUBE_ID_RE.test(value)) return value;
  let url: URL;
  try {
    url = new URL(/^https?:\/\//i.test(value) ? value : `https://${value}`);
  } catch {
    return null;
  }
  const host = url.hostname.replace(/^(www\.|m\.|music\.)/, "");
  let id: string | null = null;
  if (host === "youtu.be") {
    id = url.pathname.split("/")[1] ?? null;
  } else if (host === "youtube.com" || host === "youtube-nocookie.com") {
    const [, first, second] = url.pathname.split("/");
    id = first === "watch" ? url.searchParams.get("v") : ["shorts", "embed", "live", "v"].includes(first ?? "") ? second ?? null : null;
  }
  return id && YOUTUBE_ID_RE.test(id) ? id : null;
}

export function slugify(input: string) {
  return input
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/g, "");
}

/**
 * The article body is a tiny markdown subset, so it stays easy to edit in a textarea
 * and can never inject HTML: "## " heading, "### " FAQ question, "> " quote, ">> " pull quote (the founder's own sentence, large and shareable), "- " list item, "1. " numbered step,
 * ":: 40 | people commented" stat tile (consecutive lines form one row), blank line = new paragraph.
 */
export type Block =
  | { type: "h2"; text: string }
  | { type: "h3"; text: string }
  | { type: "p"; text: string }
  | { type: "quote"; text: string }
  | { type: "pullquote"; text: string }
  | { type: "list"; items: string[] }
  | { type: "steps"; items: string[] }
  | { type: "stats"; items: { value: string; label: string }[] };

const STEP_RE = /^\d{1,2}[.)]\s+/;
const BLOCK_START_RE = /^(## |### |>|- |:: |\d{1,2}[.)]\s)/;

export function parseBody(body: string): Block[] {
  const blocks: Block[] = [];
  for (const chunk of body.replace(/\r\n/g, "\n").split(/\n\s*\n/)) {
    const lines = chunk.split("\n").map((l) => l.trim()).filter(Boolean);
    if (lines.length === 0) continue;
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (line.startsWith("## ")) {
        blocks.push({ type: "h2", text: line.slice(3).trim() });
      } else if (line.startsWith("### ")) {
        blocks.push({ type: "h3", text: line.slice(4).trim() });
      } else if (line.startsWith(">> ")) {
        blocks.push({ type: "pullquote", text: line.slice(3).trim().replace(/^["“]|["”]$/g, "") });
      } else if (line.startsWith(">")) {
        const quote: string[] = [];
        while (i < lines.length && lines[i].startsWith(">") && !lines[i].startsWith(">> ")) quote.push(lines[i++].replace(/^>\s?/, ""));
        i--;
        blocks.push({ type: "quote", text: quote.join("\n") });
      } else if (line.startsWith("- ")) {
        const items: string[] = [];
        while (i < lines.length && lines[i].startsWith("- ")) items.push(lines[i++].slice(2).trim());
        i--;
        blocks.push({ type: "list", items });
      } else if (STEP_RE.test(line)) {
        const items: string[] = [];
        while (i < lines.length && STEP_RE.test(lines[i])) items.push(lines[i++].replace(STEP_RE, "").trim());
        i--;
        blocks.push({ type: "steps", items });
      } else if (line.startsWith(":: ")) {
        const items: { value: string; label: string }[] = [];
        while (i < lines.length && lines[i].startsWith(":: ")) {
          const [value, ...label] = lines[i++].slice(3).split("|");
          items.push({ value: value.trim(), label: label.join("|").trim() });
        }
        i--;
        blocks.push({ type: "stats", items });
      } else {
        const para: string[] = [];
        while (i < lines.length && !BLOCK_START_RE.test(lines[i])) para.push(lines[i++]);
        i--;
        blocks.push({ type: "p", text: para.join(" ") });
      }
    }
  }
  return blocks;
}

const FAQ_HEADING_RE = /^(faq|frequently asked questions)$/i;

/** In every article since December 2026. */
export const FIRST_CUSTOMER_HEADING = "Getting the first customer";

/** Older articles word the heading differently. "From that first customer to today" is about what came later. */
const FIRST_CUSTOMER_SECTION_RE = /\bfirst\b.*\bcustomers?\b/i;
const AFTER_FIRST_CUSTOMER_RE = /\bfrom (the|that|your|my) first\b/i;

/**
 * The first quote in the section about the first customer: usually the post or message that did it.
 * A pull quote only counts when there is no other, null when there is neither.
 */
export function firstCustomerQuote(blocks: Block[]): string | null {
  let inSection = false;
  let pullQuote: string | null = null;
  for (const b of blocks) {
    if (b.type === "h2") inSection = FIRST_CUSTOMER_SECTION_RE.test(b.text) && !AFTER_FIRST_CUSTOMER_RE.test(b.text);
    else if (inSection && b.type === "quote") return b.text;
    else if (inSection && b.type === "pullquote") pullQuote ??= b.text;
  }
  return pullQuote;
}

/**
 * True when the founder tells the story as "I". Some articles have the same headings but are written
 * in the third person, so this looks for an "I" in the running text, outside quotation marks.
 */
export function isToldByFounder(blocks: Block[]) {
  const hasHeading = blocks.some((b) => b.type === "h2" && b.text.trim().toLowerCase() === FIRST_CUSTOMER_HEADING.toLowerCase());
  return hasHeading && blocks.some((b) => b.type === "p" && /\bI\b/.test(b.text.replace(/["“][^"”]*["”]/g, "")));
}

/**
 * Question and answer pairs from the "## FAQ" section: each "### " question with the
 * paragraphs and list items after it. Feeds the FAQPage structured data on the story page.
 */
export function faqFromBlocks(blocks: Block[]): { question: string; answer: string }[] {
  const start = blocks.findIndex((b) => b.type === "h2" && FAQ_HEADING_RE.test(b.text.trim()));
  if (start === -1) return [];
  const faq: { question: string; answer: string[] }[] = [];
  for (const b of blocks.slice(start + 1)) {
    if (b.type === "h2") break;
    if (b.type === "h3") faq.push({ question: b.text, answer: [] });
    else if (faq.length && (b.type === "p" || b.type === "quote")) faq[faq.length - 1].answer.push(b.text);
    else if (faq.length && (b.type === "list" || b.type === "steps")) faq[faq.length - 1].answer.push(b.items.join(" "));
  }
  return faq
    .map((f) => ({ question: f.question, answer: f.answer.join(" ").trim() }))
    .filter((f) => f.question && f.answer);
}
