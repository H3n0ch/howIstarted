"use server";

import { refresh, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { endAdminSession, requireAdmin, startAdminSession } from "../lib/admin";
import {
  answersTemplate,
  DraftError,
  isAiConfigured,
  parseChatDraft,
  parseGuide,
  writeDraft,
  writeInterviewGuide,
  type Draft,
} from "../lib/ai";
import { BOARD_BUCKET, BOARD_MIGRATION, CARD_LINE_MIGRATION, isBoardTableMissing, isCardLineMissing } from "../lib/board";
import {
  BOARD_LABEL_MAX,
  BOARD_PLACES,
  BOARD_TITLE_MAX,
  BOARD_VIDEO_MAX_BYTES,
  BOARD_VIDEO_TYPE,
  CARD_LINE_MAX,
  type BoardSlotInput,
} from "../lib/board-places";
import { swapBoardPlaces } from "../lib/board-swap";
import { getPostForApplication, parseYouTubeId, POSTS_TAG, SLUG_RE, slugify } from "../lib/posts";
import { getAdminClient } from "../lib/supabase";
import { answeredFollowUps, getStoryById, IMAGE_BUCKET, IMAGE_COLUMN, saveSectionImages, STATUSES } from "../lib/story";
import { sendFollowUpsEmail } from "../lib/email";
import { IMAGE_KINDS, IMAGE_MAX_BYTES, IMAGE_MIME_TYPES, IMAGE_UPLOAD_KINDS, type ImageKind, type ImageUploadKind } from "../story/questions";
import { UUID_RE } from "../story/schema";

export async function login(_prev: { error?: string }, form: FormData): Promise<{ error?: string }> {
  if (!process.env.ADMIN_PASSWORD) return { error: "ADMIN_PASSWORD is not set on the server." };
  const ok = await startAdminSession(String(form.get("password") ?? ""));
  if (!ok) {
    await new Promise((r) => setTimeout(r, 800)); // slow down guessing
    return { error: "Wrong password." };
  }
  redirect("/admin/stories");
}

export async function logout() {
  await endAdminSession();
  redirect("/admin/login");
}

const statusInput = z.object({
  id: z.string().regex(UUID_RE),
  status: z.enum(STATUSES),
});

export async function setStatus(form: FormData) {
  await requireAdmin();
  const parsed = statusInput.safeParse({ id: form.get("id"), status: form.get("status") });
  if (!parsed.success) throw new Error("Invalid status update");

  const { id, status } = parsed.data;
  const { error } = await getAdminClient().from("applications").update({ status }).eq("id", id);
  if (error) throw new Error(`Status update failed: ${error.message}`);
  redirect(`/admin/stories/${id}?updated=${status}`);
}

// Same format as the apply form: whole dollars. The maximum is the Postgres integer limit.
const revenueInput = z
  .string()
  .trim()
  .regex(/^\d+$/, "Revenue: whole dollars only, e.g. 4000.")
  .transform(Number)
  .refine((n) => n <= 2_147_483_647, "Revenue is too high.");

/** Corrects the monthly revenue and whether the public pages may show it. */
export async function saveRevenue(form: FormData) {
  await requireAdmin();
  const id = String(form.get("id") ?? "");
  if (!UUID_RE.test(id)) throw new Error("Invalid id");
  const back = (params: Record<string, string>): never =>
    redirect(`/admin/stories/${id}?${new URLSearchParams(params)}#revenue`);

  const parsed = revenueInput.safeParse(String(form.get("revenue") ?? ""));
  if (!parsed.success) return back({ revenue_error: parsed.error.issues[0]?.message ?? "Please check the revenue." });

  const { data, error } = await getAdminClient()
    .from("applications")
    .update({ revenue_monthly_usd: parsed.data, revenue_public: form.get("revenue_public") === "1" })
    .eq("id", id)
    .select("id")
    .maybeSingle();
  if (error || !data) {
    console.error("[admin] revenue save failed:", error);
    return back({ revenue_error: "Saving failed. Try again." });
  }
  // Cards, the story page and the homepage median all read this through the posts cache.
  updateTag(POSTS_TAG);
  return back({ revenue: "saved" });
}

// ---------- Articles ----------

/** Back to the card the click came from; "at" tells the page where to show the message. */
function articleRedirect(id: string, params: Record<string, string>, at: "article" | "questions" | "publish" = "article"): never {
  redirect(`/admin/stories/${id}?${new URLSearchParams({ ...params, at })}#${at}`);
}

/** At most this many words, so a suggested address stays readable. */
const SLUG_MAX_WORDS = 6;

/**
 * Slug from the address Claude suggested (product name plus search words), else from the product name;
 * on a clash with another story, add a short suffix.
 */
async function freeSlug(productName: string, applicationId: string, suggested?: string) {
  const db = getAdminClient();
  const fromSuggestion = slugify(suggested ?? "").split("-").filter(Boolean).slice(0, SLUG_MAX_WORDS).join("-");
  const root = fromSuggestion || slugify(productName) || "story";
  for (const candidate of [root, `${root}-${applicationId.slice(0, 6)}`]) {
    const { data } = await db.from("posts").select("application_id").eq("slug", candidate).maybeSingle();
    if (!data || data.application_id === applicationId) return candidate;
  }
  return `${root}-${Date.now().toString(36)}`;
}

/**
 * Writes (or rewrites) the draft with Claude. Keeps slug and publish status of an existing post.
 * If the story has no interview guide yet, writes that at the same time, in case there is an
 * interview after all. A failed guide never blocks the article.
 */
export async function generateDraft(form: FormData) {
  await requireAdmin();
  const id = String(form.get("id") ?? "");
  if (!UUID_RE.test(id)) throw new Error("Invalid id");
  if (!isAiConfigured()) {
    articleRedirect(id, { article_error: "No AI set up: run the admin locally with Claude Code." });
  }

  const found = await getStoryById(id);
  if (!found) throw new Error("Story not found");
  const answers = found.story?.answers ?? {};
  const followUps = answeredFollowUps(found.story);
  const needsGuide = !found.story?.interview_guide?.length;

  const [draftResult, guideResult] = await Promise.allSettled([
    writeDraft(found.app, answers, followUps, found.story?.extra_material),
    needsGuide ? writeInterviewGuide(found.app, answers, followUps) : Promise.resolve(null),
  ]);

  let guideNote: string | undefined;
  if (guideResult.status === "fulfilled" && guideResult.value) {
    guideNote = (await saveGuide(id, guideResult.value)) ?? undefined;
  } else if (guideResult.status === "rejected") {
    console.error("[guide] generate with draft failed:", guideResult.reason);
    guideNote = "The interview guide could not be written. Use Interview guide under More.";
  }

  if (draftResult.status === "rejected") {
    const e = draftResult.reason;
    console.error("[article] draft failed:", e);
    articleRedirect(id, { article_error: e instanceof DraftError ? e.message : "Writing the draft failed. Try again." });
  }

  await storeDraft(id, found.app.product_name, draftResult.value);
  articleRedirect(id, {
    article: needsGuide && !guideNote ? "generated_with_guide" : "generated",
    ...(guideNote ? { guide_error: guideNote } : {}),
  });
}

/** Creates the post or replaces its title/excerpt/body. Keeps slug and publish status. */
async function storeDraft(id: string, productName: string, { slug: suggested, ...draft }: Draft) {
  const existing = await getPostForApplication(id);
  const db = getAdminClient();
  const { error } = existing
    ? await db.from("posts").update(draft).eq("id", existing.id)
    : await db.from("posts").insert({ ...draft, application_id: id, slug: await freeSlug(productName, id, suggested) });
  if (error) {
    console.error("[article] save draft failed:", error);
    articleRedirect(id, { article_error: "The draft could not be saved. Try again." });
  }
  if (existing?.status === "published") updateTag(POSTS_TAG);
}

/** Free: starts the draft from the founder's own answers, to edit by hand. */
export async function startDraftFromAnswers(form: FormData) {
  await requireAdmin();
  const id = String(form.get("id") ?? "");
  if (!UUID_RE.test(id)) throw new Error("Invalid id");
  const found = await getStoryById(id);
  if (!found) throw new Error("Story not found");
  if (await getPostForApplication(id)) articleRedirect(id, { article_error: "There is already a draft." });

  await storeDraft(id, found.app.product_name, answersTemplate(found.app, found.story?.answers ?? {}, answeredFollowUps(found.story)));
  articleRedirect(id, { article: "started" });
}

/** Free: imports the reply from claude.ai (pasted), see buildChatPrompt. */
export async function importChatDraft(form: FormData) {
  await requireAdmin();
  const id = String(form.get("id") ?? "");
  if (!UUID_RE.test(id)) throw new Error("Invalid id");
  const found = await getStoryById(id);
  if (!found) throw new Error("Story not found");

  const draft = parseChatDraft(String(form.get("reply") ?? "").slice(0, 60000));
  if (!draft) {
    articleRedirect(id, {
      article_error: 'Could not read the reply. It must start with "TITLE: …" and "EXCERPT: …", followed by the article.',
    });
  }
  await storeDraft(id, found.app.product_name, draft);
  articleRedirect(id, { article: "imported" });
}

const postInput = z.object({
  id: z.string().regex(UUID_RE),
  title: z.string().trim().min(1, "Title is empty.").max(200, "Title is too long."),
  slug: z.string().trim().toLowerCase().regex(SLUG_RE, "Slug: only a-z, 0-9 and single dashes."),
  excerpt: z.string().trim().max(300, "Excerpt is too long."),
  body: z.string().trim().min(1, "Body is empty.").max(50000, "Body is too long."),
  youtube: z.string().trim().max(300, "The YouTube link is too long."),
});

export async function savePost(form: FormData) {
  await requireAdmin();
  const parsed = postInput.safeParse({
    id: form.get("id"),
    title: form.get("title"),
    slug: form.get("slug"),
    excerpt: form.get("excerpt"),
    body: form.get("body"),
    youtube: form.get("youtube") ?? "",
  });
  const rawId = String(form.get("id") ?? "");
  if (!parsed.success) {
    if (!UUID_RE.test(rawId)) throw new Error("Invalid id");
    articleRedirect(rawId, { article_error: parsed.error.issues[0]?.message ?? "Please check the fields." });
  }
  const { id, youtube, ...rest } = parsed.data;
  const youtube_id = youtube ? parseYouTubeId(youtube) : null;
  if (youtube && !youtube_id) articleRedirect(id, { article_error: "That doesn't look like a YouTube link." });
  const fields = { ...rest, youtube_id };

  const { data, error } = await getAdminClient()
    .from("posts")
    .update(fields)
    .eq("application_id", id)
    .select("status")
    .maybeSingle();
  if (error?.code === "23505") articleRedirect(id, { article_error: "Another story already uses this slug." });
  if (error || !data) {
    console.error("[article] save failed:", error);
    articleRedirect(id, { article_error: "Saving failed. Try again." });
  }
  if (data.status === "published") updateTag(POSTS_TAG);
  articleRedirect(id, { article: "saved" });
}

export async function setPostPublished(form: FormData) {
  await requireAdmin();
  const id = String(form.get("id") ?? "");
  if (!UUID_RE.test(id)) throw new Error("Invalid id");
  const publish = form.get("publish") === "1";

  const found = await getStoryById(id);
  if (!found) throw new Error("Story not found");
  // The article says "I", so the founder must have had the chance to change these words: they approved them,
  // or got them by email and let the 7 days from section 1 of the terms pass. Without a finished questionnaire
  // they never accepted those terms, so the box in PublishSection then asks for a yes given elsewhere.
  if (publish && form.get("approved") !== "1") {
    articleRedirect(id, { article_error: "Tick the box about the founder's approval first. The story is told in their name." }, "publish");
  }

  const existing = await getPostForApplication(id);
  if (!existing) articleRedirect(id, { article_error: "Write a draft first." }, "publish");

  const { error } = await getAdminClient()
    .from("posts")
    .update({
      status: publish ? "published" : "draft",
      // Keep the first publish date when re-publishing after a fix.
      published_at: publish ? (existing.published_at ?? new Date().toISOString()) : existing.published_at,
    })
    .eq("id", existing.id);
  if (error) {
    console.error("[article] publish failed:", error);
    articleRedirect(id, { article_error: "Update failed. Try again." }, "publish");
  }
  updateTag(POSTS_TAG);
  articleRedirect(id, { article: publish ? "published" : "unpublished" }, "publish");
}

/**
 * The Show/Hide button in the story list. Only for stories that were online before: the first time goes through
 * setPostPublished, which asks for the founder's approval. The publish date stays, so a story returns to its old place.
 */
export async function setPostVisible(form: FormData) {
  await requireAdmin();
  const id = String(form.get("id") ?? "");
  if (!UUID_RE.test(id)) throw new Error("Invalid id");
  const { data, error } = await getAdminClient()
    .from("posts")
    .update({ status: form.get("show") === "1" ? "published" : "draft" })
    .eq("application_id", id)
    .not("published_at", "is", null)
    .select("id")
    .maybeSingle();
  if (error) throw new Error(`Show/hide failed: ${error.message}`);
  if (!data) throw new Error("This story was never published. Publish it on its own page first.");
  updateTag(POSTS_TAG);
  refresh();
}

// ---------- Follow-up round ----------

/**
 * Sends the follow-up questions (edited by the admin, one per line) to the founder. They answer
 * on their story link. Answers from earlier rounds stay; skipped questions are dropped.
 */
export async function sendFollowUps(form: FormData) {
  await requireAdmin();
  const id = String(form.get("id") ?? "");
  if (!UUID_RE.test(id)) throw new Error("Invalid id");
  const questions = String(form.get("questions") ?? "")
    .split(/\r?\n/)
    .map((l) => l.replace(/^\s*(?:\d+[.)]|[-*•])\s*/, "").trim().slice(0, 500))
    .filter(Boolean)
    .slice(0, 10);
  if (questions.length === 0) articleRedirect(id, { article_error: "Add at least one question, one per line." }, "questions");

  const found = await getStoryById(id);
  if (!found) throw new Error("Story not found");
  if (!found.app.questionnaire_completed_at) {
    articleRedirect(id, { article_error: "The founder has not finished the questionnaire yet." }, "questions");
  }

  const { error } = await getAdminClient()
    .from("story_answers")
    .update({
      follow_up_answers: [...answeredFollowUps(found.story), ...questions.map((question) => ({ question, answer: "" }))],
      follow_ups_sent_at: new Date().toISOString(),
      follow_ups_answered_at: null,
    })
    .eq("application_id", id);
  if (error) {
    console.error("[follow-ups] save failed:", error);
    articleRedirect(id, {
      article_error: /follow_up/.test(error.message)
        ? "The follow-up columns are missing. Run supabase/migrations/20261211120000_follow_up_round.sql."
        : "The questions could not be saved. Try again.",
    }, "questions");
  }

  let sent = false;
  try {
    sent = await sendFollowUpsEmail({
      name: found.app.name,
      email: found.app.email,
      product_name: found.app.product_name,
      token: found.app.story_token,
      questions,
    });
  } catch (e) {
    console.error("[follow-ups] email failed:", e);
  }
  if (!sent) {
    articleRedirect(id, { article_error: "Saved, but the email failed. Send the founder their story link yourself." }, "questions");
  }
  articleRedirect(id, { article: "follow_ups_sent" }, "questions");
}

// ---------- Interview guide ----------

function guideRedirect(id: string, params: Record<string, string>): never {
  redirect(`/admin/stories/${id}?${new URLSearchParams(params)}#interview-guide`);
}

/** Saves the guide (null clears it). Returns an error message, or null when saved. */
async function saveGuide(id: string, questions: string[] | null): Promise<string | null> {
  // Upsert: older applications may have no story_answers row yet.
  const { error } = await getAdminClient()
    .from("story_answers")
    .upsert(
      { application_id: id, interview_guide: questions, interview_guide_at: questions ? new Date().toISOString() : null },
      { onConflict: "application_id" },
    );
  if (!error) return null;
  console.error("[guide] save failed:", error);
  return /interview_guide/.test(error.message)
    ? "The interview_guide column is missing. Run supabase/migrations/20261210160000_interview_guide.sql."
    : "The guide could not be saved. Try again.";
}

async function storeGuide(id: string, questions: string[] | null) {
  const error = await saveGuide(id, questions);
  if (error) guideRedirect(id, { guide_error: error });
}

/** Writes (or rewrites) the personal interview guide from all of the founder's answers. */
export async function generateInterviewGuide(form: FormData) {
  await requireAdmin();
  const id = String(form.get("id") ?? "");
  if (!UUID_RE.test(id)) throw new Error("Invalid id");
  if (!isAiConfigured()) guideRedirect(id, { guide_error: "No AI set up: run the admin locally with Claude Code." });

  const found = await getStoryById(id);
  if (!found) throw new Error("Story not found");

  let questions;
  try {
    questions = await writeInterviewGuide(found.app, found.story?.answers ?? {}, answeredFollowUps(found.story));
  } catch (e) {
    console.error("[guide] generate failed:", e);
    guideRedirect(id, { guide_error: e instanceof DraftError ? e.message : "Writing the guide failed. Try again." });
  }
  await storeGuide(id, questions);
  guideRedirect(id, { guide: "generated" });
}

/** Free: imports the numbered list pasted from claude.ai, see buildGuideChatPrompt. */
export async function importInterviewGuide(form: FormData) {
  await requireAdmin();
  const id = String(form.get("id") ?? "");
  if (!UUID_RE.test(id)) throw new Error("Invalid id");
  const questions = parseGuide(String(form.get("reply") ?? "").slice(0, 20000));
  if (!questions) guideRedirect(id, { guide_error: 'Could not read the reply. Paste the numbered list ("1. …", "2. …").' });
  await storeGuide(id, questions);
  guideRedirect(id, { guide: "imported" });
}

/** Back to the standard question list. */
export async function clearInterviewGuide(form: FormData) {
  await requireAdmin();
  const id = String(form.get("id") ?? "");
  if (!UUID_RE.test(id)) throw new Error("Invalid id");
  await storeGuide(id, null);
  guideRedirect(id, { guide: "cleared" });
}

const EXTRA_MAX_LENGTH = 150_000;

/** Saves what the founder sent later, or an interview transcript (empty removes it). The next draft uses it. */
export async function saveExtraMaterial(form: FormData) {
  await requireAdmin();
  const id = String(form.get("id") ?? "");
  if (!UUID_RE.test(id)) throw new Error("Invalid id");
  const back = (params: Record<string, string>): never =>
    redirect(`/admin/stories/${id}?${new URLSearchParams(params)}#extra`);

  const extra = String(form.get("extra") ?? "").trim();
  if (extra.length > EXTRA_MAX_LENGTH) {
    return back({ extra_error: "The text is too long (150,000 characters at most). Nothing was saved." });
  }
  // Upsert: older applications may have no story_answers row yet.
  const { error } = await getAdminClient()
    .from("story_answers")
    .upsert({ application_id: id, extra_material: extra || null }, { onConflict: "application_id" });
  if (error) {
    console.error("[extra] save failed:", error);
    return back({
      extra_error: /extra_material/.test(error.message)
        ? "The extra_material column is missing. Run supabase/migrations/20261212120000_extra_material.sql."
        : "The text could not be saved. Try again.",
    });
  }
  return back({ extra: extra ? "saved" : "removed" });
}

// ---------- Founder photo and product image ----------

const imageKind = z.enum(IMAGE_KINDS);

/** Signed URL so the admin's browser uploads straight to the public story-images bucket. */
export async function createAdminImageUploadUrl(
  id: string,
  kind: ImageUploadKind,
  file: { type: string; size: number },
): Promise<{ ok: true; signedUrl: string; path: string } | { ok: false; error: string }> {
  await requireAdmin();
  if (!UUID_RE.test(id) || !IMAGE_UPLOAD_KINDS.includes(kind)) return { ok: false, error: "Invalid request." };
  const ext = IMAGE_MIME_TYPES[file?.type];
  if (!ext) return { ok: false, error: "Please choose a PNG, JPG or WebP image." };
  if (!(file.size > 0) || file.size > IMAGE_MAX_BYTES) return { ok: false, error: "The image must be 5 MB or smaller." };

  const path = `${id}/${kind}-${randomUUID()}.${ext}`;
  const { data, error } = await getAdminClient().storage.from(IMAGE_BUCKET).createSignedUploadUrl(path);
  if (error || !data) {
    console.error("[admin] signed image upload url failed:", error);
    return { ok: false, error: "Upload is not available right now." };
  }
  return { ok: true, signedUrl: data.signedUrl, path };
}

/** Sets (path) or removes (null) the founder photo or product image, and deletes the file it replaces. */
export async function setStoryImage(
  id: string,
  kind: ImageKind,
  path: string | null,
): Promise<{ ok: true } | { ok: false; error: string }> {
  await requireAdmin();
  if (!UUID_RE.test(id) || !imageKind.safeParse(kind).success) return { ok: false, error: "Invalid request." };
  if (path !== null && (typeof path !== "string" || path.length > 300 || !path.startsWith(`${id}/`))) {
    return { ok: false, error: "The upload does not belong to this story." };
  }

  const found = await getStoryById(id);
  if (!found) return { ok: false, error: "Story not found." };
  const column = IMAGE_COLUMN[kind];
  const previous = found.story?.[column] ?? null;

  const db = getAdminClient();
  // Upsert: the founder may not have opened the questionnaire yet, so there may be no row.
  const { error } = await db
    .from("story_answers")
    .upsert({ application_id: id, [column]: path }, { onConflict: "application_id" });
  if (error) {
    console.error("[admin] set image failed:", error);
    return { ok: false, error: "Saving failed. Try again." };
  }

  if (previous && previous !== path) {
    const { error: removeError } = await db.storage.from(IMAGE_BUCKET).remove([previous]);
    if (removeError) console.error("[admin] removing old image failed (non-fatal):", removeError);
  }

  const post = await getPostForApplication(id);
  if (post?.status === "published") updateTag(POSTS_TAG);
  return { ok: true };
}

/** Stores the pictures of one article section. */
export async function setSectionImages(id: string, section: string, images: { path: string; caption: string }[]) {
  await requireAdmin();
  const found = UUID_RE.test(id) ? await getStoryById(id) : null;
  if (!found) return { ok: false as const, error: "Story not found." };
  const res = await saveSectionImages(id, found.story?.section_images, section, images);
  if (res.ok && (await getPostForApplication(id))?.status === "published") updateTag(POSTS_TAG);
  return res;
}

// ---------- Storyboard: what is pinned to which place on the home page ----------

type BoardResult = { ok: true } | { ok: false; error: string };

const boardPlace = z.number().int().min(1).max(BOARD_PLACES);
const boardSlotInput = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("story"), place: boardPlace, postId: z.string().regex(UUID_RE, "Choose a story.") }),
  z.object({
    kind: z.literal("video"),
    place: boardPlace,
    path: z.string().regex(/^[0-9a-f-]{36}\.mp4$/, "Choose a video."),
    title: z.string().trim().min(1, "The video needs a title.").max(BOARD_TITLE_MAX, "The title is too long."),
    label: z.string().trim().max(BOARD_LABEL_MAX, "The small line is too long."),
    postId: z.string().regex(UUID_RE).nullable(),
  }),
]);

function boardError(error: { code?: string; message: string }): BoardResult {
  console.error("[board] save failed:", error);
  if (isBoardTableMissing(error)) return { ok: false, error: `Run ${BOARD_MIGRATION} in the Supabase SQL editor first.` };
  if (error.code === "23505") return { ok: false, error: "This story already hangs on another place. Set that place to Automatic first." };
  return { ok: false, error: "Saving failed. Try again." };
}

/** Deletes a clip that its place no longer shows. Never fatal. */
async function removeBoardVideo(path: string | null | undefined) {
  if (!path) return;
  const { error } = await getAdminClient().storage.from(BOARD_BUCKET).remove([path]);
  if (error) console.error("[board] removing old video failed (non-fatal):", error);
}

/** Signed URL so the admin's browser uploads straight to the public board-videos bucket. */
export async function createBoardVideoUploadUrl(file: {
  type: string;
  size: number;
}): Promise<{ ok: true; signedUrl: string; path: string } | { ok: false; error: string }> {
  await requireAdmin();
  if (file?.type !== BOARD_VIDEO_TYPE) return { ok: false, error: "Please choose an MP4 video." };
  if (!(file.size > 0) || file.size > BOARD_VIDEO_MAX_BYTES) return { ok: false, error: "The video must be 10 MB or smaller." };
  const path = `${randomUUID()}.mp4`;
  const { data, error } = await getAdminClient().storage.from(BOARD_BUCKET).createSignedUploadUrl(path);
  if (error || !data) {
    console.error("[board] signed upload url failed:", error);
    return { ok: false, error: `Upload is not available. Did you run ${BOARD_MIGRATION}?` };
  }
  return { ok: true, signedUrl: data.signedUrl, path };
}

/** Pins a story or a video to one place. */
export async function saveBoardSlot(input: BoardSlotInput): Promise<BoardResult> {
  await requireAdmin();
  const parsed = boardSlotInput.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Please check the fields." };
  const v = parsed.data;

  const db = getAdminClient();
  const previous = await db.from("board_slots").select("video_path").eq("slot", v.place).maybeSingle();
  if (previous.error) return boardError(previous.error);
  const video = v.kind === "video" ? { video_path: v.path, title: v.title, label: v.label || null } : { video_path: null, title: null, label: null };
  const { error } = await db.from("board_slots").upsert({ slot: v.place, kind: v.kind, post_id: v.postId, ...video });
  if (error) return boardError(error);

  const old = previous.data?.video_path;
  if (old !== video.video_path) await removeBoardVideo(old);
  updateTag(POSTS_TAG);
  return { ok: true };
}

/** The big line on a story's card. Empty: back to automatic. */
export async function saveCardLine(slug: string, line: string): Promise<BoardResult> {
  await requireAdmin();
  const parsed = z
    .object({ slug: z.string().regex(SLUG_RE, "Story not found."), line: z.string().trim().max(CARD_LINE_MAX, "The line is too long.") })
    .safeParse({ slug, line });
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Please check the field." };
  const { data, error } = await getAdminClient()
    .from("posts")
    .update({ card_line: parsed.data.line || null })
    .eq("slug", parsed.data.slug)
    .select("id")
    .maybeSingle();
  if (error) {
    console.error("[board] saving the card line failed:", error);
    return { ok: false, error: isCardLineMissing(error) ? `Run ${CARD_LINE_MIGRATION} in the Supabase SQL editor first.` : "Saving failed. Try again." };
  }
  if (!data) return { ok: false, error: "Story not found." };
  updateTag(POSTS_TAG);
  return { ok: true };
}

/** Dragging one card onto another in /admin/board. */
export async function swapBoardSlots(from: number, to: number): Promise<BoardResult> {
  await requireAdmin();
  if (!boardPlace.safeParse(from).success || !boardPlace.safeParse(to).success || from === to) return { ok: false, error: "Invalid place." };
  const error = await swapBoardPlaces(from, to);
  if (error) return { ok: false, error };
  updateTag(POSTS_TAG);
  return { ok: true };
}

/** Back to automatic. */
export async function clearBoardSlot(place: number): Promise<BoardResult> {
  await requireAdmin();
  if (!boardPlace.safeParse(place).success) return { ok: false, error: "Invalid place." };
  const { data, error } = await getAdminClient().from("board_slots").delete().eq("slot", place).select("video_path").maybeSingle();
  if (error) return boardError(error);
  await removeBoardVideo(data?.video_path);
  updateTag(POSTS_TAG);
  return { ok: true };
}
