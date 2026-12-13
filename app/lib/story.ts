import "server-only";
import { getAdminClient, isSupabaseConfigured } from "./supabase";
import { UUID_RE, type Answers } from "../story/schema";
import { z } from "zod";
import type { ImageKind } from "../story/questions";
import { CAPTION_MAX_LENGTH, IMAGE_SECTIONS, IMAGES_PER_SECTION, type SectionImage, type ShownSectionImage } from "./section-images";

export const PROOF_BUCKET = "revenue-proofs";

/** Public bucket: founder photo, workspace photo and product image, shown on published stories. */
export const IMAGE_BUCKET = "story-images";

/** Which story_answers column holds each image. */
export const IMAGE_COLUMN = {
  founder: "founder_photo_path",
  workspace: "workspace_photo_path",
  product: "product_image_path",
} as const satisfies Record<ImageKind, keyof StoryAnswers>;

/** Public URL of a file in IMAGE_BUCKET. Paths are ours (<uuid>/<uuid>.<ext>), so no escaping needed. */
export function publicImageUrl(path: string | null | undefined): string | null {
  const base = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!path || !base) return null;
  return `${base.replace(/\/+$/, "")}/storage/v1/object/public/${IMAGE_BUCKET}/${path}`;
}

export const STATUSES = ["new", "story", "video", "rejected"] as const;
export type Status = (typeof STATUSES)[number];

export type Application = {
  id: string;
  name: string;
  email: string;
  product_name: string;
  product_url: string;
  revenue_monthly_usd: number | null;
  first_customers_story: string;
  social_handle: string | null;
  created_at: string;
  status: Status;
  story_token: string;
  questionnaire_completed_at: string | null;
  product_type: string | null;
  first_customer_channel: string | null;
  started_month: string | null;
  days_to_first_customer: number | null;
  tools: string[] | null;
  revenue_public: boolean;
};

/** One question of the follow-up round. answer is "" until the founder answers. */
export type FollowUp = { question: string; answer: string };

/** Follow-up answers that have text, safe on rows written before the migration. */
export function answeredFollowUps(story: StoryAnswers | null | undefined): FollowUp[] {
  return (story?.follow_up_answers ?? []).filter((f) => f?.question && f.answer?.trim());
}

/** Questions of the current round that the founder has not answered yet. */
export function openFollowUps(story: StoryAnswers | null | undefined): FollowUp[] {
  if (!story?.follow_ups_sent_at || story.follow_ups_answered_at) return [];
  return (story.follow_up_answers ?? []).filter((f) => f?.question && !f.answer?.trim());
}

/** The founder has questions waiting on their story link. */
export function hasOpenFollowUps(story: StoryAnswers | null | undefined) {
  return openFollowUps(story).length > 0;
}

export type StoryAnswers = {
  id: string;
  application_id: string;
  answers: Answers;
  current_step: number;
  revenue_screenshot_path: string | null;
  /** Missing until 20261210150000_post_screenshot.sql has run. */
  post_screenshot_path?: string | null;
  founder_photo_path: string | null;
  product_image_path: string | null;
  /** Missing until 20261212130000_workplace.sql has run. */
  workspace_photo_path?: string | null;
  /** Missing until 20261213130000_section_images.sql has run. */
  section_images?: SectionImage[] | null;
  /** Missing until 20261210160000_interview_guide.sql has run. */
  interview_guide?: string[] | null;
  interview_guide_at?: string | null;
  /** Missing until 20261212120000_extra_material.sql has run. */
  extra_material?: string | null;
  /** Missing until 20261211120000_follow_up_round.sql has run. */
  follow_up_answers?: FollowUp[] | null;
  follow_ups_sent_at?: string | null;
  follow_ups_answered_at?: string | null;
  consent_publish: boolean;
  open_to_video: boolean;
  created_at: string;
  updated_at: string;
};

const APP_COLUMNS =
  "id, name, email, product_name, product_url, revenue_monthly_usd, first_customers_story, social_handle, created_at, status, story_token, questionnaire_completed_at, product_type, first_customer_channel, started_month, days_to_first_customer, tools, revenue_public";

/** PostgREST returns a 1:1 embed as an object, but be safe if it ever comes back as an array. */
function one<T>(v: T | T[] | null | undefined): T | null {
  if (Array.isArray(v)) return v[0] ?? null;
  return v ?? null;
}

type Row = Application & { story_answers: StoryAnswers | StoryAnswers[] | null };

function split(row: Row) {
  const { story_answers, ...app } = row;
  return { app: app as Application, story: one(story_answers) };
}

/** The only way the public questionnaire finds an application: by its secret token. */
export async function getStoryByToken(token: string) {
  if (!UUID_RE.test(token) || !isSupabaseConfigured()) return null;
  const { data, error } = await getAdminClient()
    .from("applications")
    .select(`${APP_COLUMNS}, story_answers(*)`)
    .eq("story_token", token)
    .maybeSingle();
  if (error) {
    console.error("[story] lookup failed:", error);
    throw new Error("Story lookup failed");
  }
  return data ? split(data as unknown as Row) : null;
}

export async function getStoryById(id: string) {
  if (!UUID_RE.test(id) || !isSupabaseConfigured()) return null;
  const { data, error } = await getAdminClient()
    .from("applications")
    .select(`${APP_COLUMNS}, story_answers(*)`)
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(`Story lookup failed: ${error.message}`);
  return data ? split(data as unknown as Row) : null;
}

export function revenueRange(usd: number | null) {
  if (usd == null) return "n/a";
  if (usd < 1000) return "< $1K";
  if (usd < 2000) return "$1K–2K";
  if (usd < 5000) return "$2K–5K";
  if (usd < 10000) return "$5K–10K";
  if (usd < 50000) return "$10K–50K";
  return "$50K+";
}

/** The pictures for single article sections, with their public addresses. */
export function shownSectionImages(images: SectionImage[] | null | undefined): ShownSectionImage[] {
  return (images ?? []).flatMap((image) => {
    const url = publicImageUrl(image.path);
    return url ? [{ ...image, url }] : [];
  });
}

const sectionImagesInput = z.object({
  section: z.enum(IMAGE_SECTIONS.map((s) => s.key)),
  images: z
    .array(z.object({ path: z.string().max(300), caption: z.string().trim().max(CAPTION_MAX_LENGTH, "The caption is too long.") }))
    .max(IMAGES_PER_SECTION, `Up to ${IMAGES_PER_SECTION} pictures per section.`),
});

/**
 * Replaces the pictures of one section and deletes the files that are gone.
 * The caller has checked that the person may edit this application.
 */
export async function saveSectionImages(
  applicationId: string,
  current: SectionImage[] | null | undefined,
  section: unknown,
  images: unknown,
): Promise<{ ok: true; images: ShownSectionImage[] } | { ok: false; error: string }> {
  const parsed = sectionImagesInput.safeParse({ section, images });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Please check the pictures." };
  // Only accept paths we handed out for this application.
  const prefix = `${applicationId}/section-`;
  if (parsed.data.images.some((i) => !i.path.startsWith(prefix) || !/^[0-9a-f-]+\.(png|jpg|webp)$/.test(i.path.slice(prefix.length)))) {
    return { ok: false, error: "The upload does not belong to this story." };
  }

  const all = current ?? [];
  const next = parsed.data.images.map((i): SectionImage => ({ section: parsed.data.section, ...i }));
  const db = getAdminClient();
  const { error } = await db
    .from("story_answers")
    .upsert(
      { application_id: applicationId, section_images: [...all.filter((i) => i.section !== parsed.data.section), ...next] },
      { onConflict: "application_id" },
    );
  if (error) {
    console.error("[story] saving section images failed:", error);
    return { ok: false, error: "Saving the picture failed. Please try again in a moment." };
  }

  const kept = new Set(next.map((i) => i.path));
  const removed = all.filter((i) => i.section === parsed.data.section && !kept.has(i.path)).map((i) => i.path);
  if (removed.length) {
    const { error: removeError } = await db.storage.from(IMAGE_BUCKET).remove(removed);
    if (removeError) console.error("[story] removing section images failed (non-fatal):", removeError);
  }
  return { ok: true, images: shownSectionImages(next) };
}
