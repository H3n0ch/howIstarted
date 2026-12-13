import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import type { SectionImage, ShownSectionImage } from "./section-images";
import { publicImageUrl, shownSectionImages } from "./story";
import { getAdminClient, isSupabaseConfigured } from "./supabase";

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
};

type ImagePaths = {
  founder_photo_path: string | null;
  workspace_photo_path: string | null;
  product_image_path: string | null;
};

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
    story_answers: ImagePaths | ImagePaths[] | null;
  } | null;
};

const PUBLIC_SELECT =
  "slug, title, excerpt, body, published_at, youtube_id, applications(name, social_handle, product_name, product_url, revenue_monthly_usd, revenue_public, first_customer_channel, days_to_first_customer, story_answers(founder_photo_path, workspace_photo_path, product_image_path))";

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
  };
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
  return (data as unknown as PublicRow[]).map(toPublic).filter((p): p is PublicPost => p !== null);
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
 * and can never inject HTML: "## " heading, "### " FAQ question, "> " quote, "- " list item, "1. " numbered step,
 * ":: 40 | people commented" stat tile (consecutive lines form one row), blank line = new paragraph.
 */
export type Block =
  | { type: "h2"; text: string }
  | { type: "h3"; text: string }
  | { type: "p"; text: string }
  | { type: "quote"; text: string }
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
      } else if (line.startsWith(">")) {
        const quote: string[] = [];
        while (i < lines.length && lines[i].startsWith(">")) quote.push(lines[i++].replace(/^>\s?/, ""));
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
