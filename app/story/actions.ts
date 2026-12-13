"use server";

import { randomUUID } from "node:crypto";
import { z } from "zod";
import { getAdminClient } from "../lib/supabase";
import { getStoryByToken, hasOpenFollowUps, IMAGE_BUCKET, openFollowUps, PROOF_BUCKET, saveSectionImages } from "../lib/story";
import { sendFollowUpsAnsweredEmail, sendStoryCompletedEmail } from "../lib/email";
import {
  ANSWER_MAX_LENGTH,
  IMAGE_MAX_BYTES,
  IMAGE_MIME_TYPES,
  IMAGE_UPLOAD_KINDS,
  PROOF_KINDS,
  PROOF_MAX_BYTES,
  PROOF_MIME_TYPES,
  FORM_QUESTIONS,
  SCREENS,
  TOTAL_STEPS,
  type ImageUploadKind,
  type ProofKind,
} from "./questions";
import { formatAnswer } from "./format";
import { finishSchema, firstIncompleteScreen, validateScreen, type Answers, type FieldErrors } from "./schema";

export type StepResult =
  | { ok: true }
  | { ok: false; error: string; fieldErrors?: FieldErrors; step?: number; completed?: boolean };

const INVALID = "This link is not valid anymore. Please use the link from your email.";
const ALREADY_DONE = "You already submitted your story. Thanks!";
const DB_ERROR = "Saving failed. Please try again in a moment.";

async function loadOpenStory(token: unknown) {
  if (typeof token !== "string") return { error: INVALID } as const;
  const found = await getStoryByToken(token).catch(() => null);
  if (!found) return { error: INVALID } as const;
  if (found.app.questionnaire_completed_at) return { error: ALREADY_DONE, completed: true } as const;
  return { found } as const;
}

/** Validates the answers of one screen and merges them into story_answers. Called on every "Next". */
export async function saveStoryStep(token: string, screen: number, values: unknown): Promise<StepResult> {
  const questions = Number.isInteger(screen) ? SCREENS[screen]?.questions : undefined;
  if (!questions) return { ok: false, error: "Unknown step." };

  const parsed = validateScreen(questions, values);
  if (!parsed.ok) return { ok: false, error: "Please check your answers.", fieldErrors: parsed.errors };

  const loaded = await loadOpenStory(token);
  if (!loaded.found) return { ok: false, error: loaded.error, completed: loaded.completed };

  const { app, story } = loaded.found;
  const { error } = await getAdminClient()
    .from("story_answers")
    .upsert(
      {
        application_id: app.id,
        answers: { ...(story?.answers ?? {}), ...parsed.values },
        current_step: Math.min(Math.max(story?.current_step ?? 0, screen + 1), TOTAL_STEPS - 1),
      },
      { onConflict: "application_id" },
    );
  if (error) {
    console.error("[story] save step failed:", error);
    return { ok: false, error: DB_ERROR };
  }
  return { ok: true };
}

/** Returns a one-time signed URL so the browser uploads straight to the private bucket. */
export async function createProofUploadUrl(
  token: string,
  kind: ProofKind,
  file: { type: string; size: number },
): Promise<{ ok: true; signedUrl: string; path: string } | { ok: false; error: string }> {
  if (!PROOF_KINDS.includes(kind)) return { ok: false, error: "Unknown upload." };
  const ext = PROOF_MIME_TYPES[file?.type];
  if (!ext) return { ok: false, error: "Please upload an image (PNG, JPG, WebP, GIF, HEIC) or a PDF." };
  if (!(file.size > 0) || file.size > PROOF_MAX_BYTES) return { ok: false, error: "The file must be 5 MB or smaller." };

  const loaded = await loadOpenStory(token);
  if (!loaded.found) return { ok: false, error: loaded.error };

  // Revenue screenshots keep the old "<uuid>.<ext>" name; post screenshots get a prefix.
  const path = `${loaded.found.app.id}/${kind === "post" ? "post-" : ""}${randomUUID()}.${ext}`;
  const { data, error } = await getAdminClient().storage.from(PROOF_BUCKET).createSignedUploadUrl(path);
  if (error || !data) {
    console.error("[story] signed upload url failed:", error);
    return { ok: false, error: "Upload is not available right now. You can skip it." };
  }
  return { ok: true, signedUrl: data.signedUrl, path };
}

/** Same as createProofUploadUrl, for every picture that is shown in the article (public bucket). */
export async function createImageUploadUrl(
  token: string,
  kind: ImageUploadKind,
  file: { type: string; size: number },
): Promise<{ ok: true; signedUrl: string; path: string } | { ok: false; error: string }> {
  if (!IMAGE_UPLOAD_KINDS.includes(kind)) return { ok: false, error: "Unknown image." };
  const ext = IMAGE_MIME_TYPES[file?.type];
  if (!ext) return { ok: false, error: "Please choose a PNG, JPG or WebP image." };
  if (!(file.size > 0) || file.size > IMAGE_MAX_BYTES) return { ok: false, error: "The image must be 5 MB or smaller." };

  const loaded = await loadOpenStory(token);
  if (!loaded.found) return { ok: false, error: loaded.error };

  const path = `${loaded.found.app.id}/${kind}-${randomUUID()}.${ext}`;
  const { data, error } = await getAdminClient().storage.from(IMAGE_BUCKET).createSignedUploadUrl(path);
  if (error || !data) {
    console.error("[story] signed image upload url failed:", error);
    return { ok: false, error: "Upload is not available right now. You can skip it." };
  }
  return { ok: true, signedUrl: data.signedUrl, path };
}

/** Stores the pictures of one article section. Called after every upload, caption and removal. */
export async function saveStorySectionImages(token: string, section: string, images: { path: string; caption: string }[]) {
  const loaded = await loadOpenStory(token);
  if (!loaded.found) return { ok: false as const, error: loaded.error };
  const { app, story } = loaded.found;
  return saveSectionImages(app.id, story?.section_images, section, images);
}

/** Final submit: checks every required answer, saves permissions, marks the story completed. */
export async function finishStory(
  token: string,
  input: {
    screenshotPath: string | null;
    postScreenshotPath: string | null;
    postText: string;
    founderPhotoPath: string | null;
    workspacePhotoPath: string | null;
    productImagePath: string | null;
    consent: boolean;
    privacyConsent: boolean;
    revenuePublic: boolean;
    openToVideo: boolean;
  },
): Promise<StepResult> {
  const loaded = await loadOpenStory(token);
  if (!loaded.found) return { ok: false, error: loaded.error, completed: loaded.completed };
  const { app, story } = loaded.found;

  const missing = firstIncompleteScreen(story?.answers ?? {});
  if (missing !== -1) {
    return { ok: false, step: missing, error: "This one is still missing." };
  }

  const parsed = finishSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Please check the form." };
  }
  const {
    screenshotPath,
    postScreenshotPath,
    postText,
    founderPhotoPath,
    workspacePhotoPath,
    productImagePath,
    revenuePublic,
    openToVideo,
  } = parsed.data;
  const answers: Answers = { ...(story?.answers ?? {}), q9: postText };
  // Only accept paths we handed out for this application.
  const uploads = [screenshotPath, postScreenshotPath, founderPhotoPath, workspacePhotoPath, productImagePath];
  if (uploads.some((p) => p && !p.startsWith(`${app.id}/`))) {
    return { ok: false, error: "An upload does not belong to this story. Please upload again." };
  }

  const db = getAdminClient();
  const { error: saveError } = await db.from("story_answers").upsert(
    {
      application_id: app.id,
      answers,
      current_step: TOTAL_STEPS - 1,
      revenue_screenshot_path: screenshotPath ?? story?.revenue_screenshot_path ?? null,
      founder_photo_path: founderPhotoPath ?? story?.founder_photo_path ?? null,
      product_image_path: productImagePath ?? story?.product_image_path ?? null,
      // Only sent when there is a new one, so a database without the column still accepts the rest.
      ...(postScreenshotPath ? { post_screenshot_path: postScreenshotPath } : {}),
      ...(workspacePhotoPath ? { workspace_photo_path: workspacePhotoPath } : {}),
      consent_publish: true,
      open_to_video: openToVideo,
    },
    { onConflict: "application_id" },
  );
  if (saveError) {
    console.error("[story] final save failed:", saveError);
    return { ok: false, error: DB_ERROR };
  }

  // The `is null` guard makes a double click or a second tab a no-op instead of a resubmit.
  const { data: marked, error: markError } = await db
    .from("applications")
    .update({ questionnaire_completed_at: new Date().toISOString(), revenue_public: revenuePublic })
    .eq("id", app.id)
    .is("questionnaire_completed_at", null)
    .select("id");
  if (markError) {
    console.error("[story] mark completed failed:", markError);
    return { ok: false, error: DB_ERROR };
  }

  if (marked && marked.length > 0) {
    try {
      await sendStoryCompletedEmail({
        id: app.id,
        name: app.name,
        email: app.email,
        product_name: app.product_name,
        product_url: app.product_url,
        revenue_monthly_usd: app.revenue_monthly_usd,
        first_price: formatAnswer(questionById("q28"), answers.q28),
        first_customers_story: app.first_customers_story,
        first_customer_day: answers.q51 ?? answers.q31 ?? "",
        post_text: postText,
        has_post_screenshot: Boolean(postScreenshotPath ?? story?.post_screenshot_path),
        open_to_video: openToVideo,
      });
    } catch (e) {
      console.error("[story] admin email failed (non-fatal):", e);
    }
  }
  return { ok: true };
}

function questionById(id: string) {
  const found = FORM_QUESTIONS.find((q) => q.id === id);
  if (!found) throw new Error(`Unknown question ${id}`);
  return found;
}

const followUpInput = z.array(z.string().trim().max(ANSWER_MAX_LENGTH, "One answer is too long.")).max(15);

/**
 * The founder answers the editor's follow-up questions on their story link. Empty answers are
 * fine (they skip that one), but at least one must have text.
 */
export async function answerFollowUps(token: string, input: unknown): Promise<StepResult> {
  if (typeof token !== "string") return { ok: false, error: INVALID };
  const found = await getStoryByToken(token).catch(() => null);
  if (!found) return { ok: false, error: INVALID };
  const { app, story } = found;
  if (!hasOpenFollowUps(story)) return { ok: false, error: "There are no open questions right now. Thanks!", completed: true };

  const parsed = followUpInput.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Please check your answers." };
  const open = openFollowUps(story);
  if (parsed.data.length !== open.length) return { ok: false, error: "The questions changed. Please reload the page." };
  if (parsed.data.every((a) => !a)) return { ok: false, error: "Please answer at least one question." };

  // Earlier rounds keep their answers; this round's open questions get the new ones.
  const newAnswers = new Map(open.map((f, i) => [f, parsed.data[i]]));
  const all = story!.follow_up_answers ?? [];
  const followUps = all.map((f) => (newAnswers.has(f) ? { question: f.question, answer: newAnswers.get(f)! } : f));
  const { data: saved, error } = await getAdminClient()
    .from("story_answers")
    .update({ follow_up_answers: followUps, follow_ups_answered_at: new Date().toISOString() })
    .eq("application_id", app.id)
    .is("follow_ups_answered_at", null)
    .select("id");
  if (error) {
    console.error("[story] follow-up save failed:", error);
    return { ok: false, error: DB_ERROR };
  }

  if (saved && saved.length > 0) {
    try {
      await sendFollowUpsAnsweredEmail({
        id: app.id,
        name: app.name,
        email: app.email,
        product_name: app.product_name,
        followUps: open.map((f, i) => ({ question: f.question, answer: parsed.data[i] })),
      });
    } catch (e) {
      console.error("[story] follow-up admin email failed (non-fatal):", e);
    }
  }
  return { ok: true };
}
