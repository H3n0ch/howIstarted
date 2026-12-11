"use server";

import { randomUUID } from "node:crypto";
import { getAdminClient } from "../lib/supabase";
import { getStoryByToken, IMAGE_BUCKET, PROOF_BUCKET } from "../lib/story";
import { sendStoryCompletedEmail } from "../lib/email";
import {
  IMAGE_KINDS,
  IMAGE_MAX_BYTES,
  IMAGE_MIME_TYPES,
  PROOF_KINDS,
  PROOF_MAX_BYTES,
  PROOF_MIME_TYPES,
  SCREENS,
  TOTAL_STEPS,
  type ImageKind,
  type ProofKind,
} from "./questions";
import { formatAnswer } from "./format";
import { finishSchema, firstIncompleteScreen, validateQuestion, type Answers } from "./schema";

export type StepResult =
  | { ok: true }
  | { ok: false; error: string; step?: number; completed?: boolean };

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

/** Validates one answer and merges it into story_answers. Called on every "Next" and "Skip". */
export async function saveStoryStep(token: string, screen: number, value: unknown): Promise<StepResult> {
  const question = Number.isInteger(screen) ? SCREENS[screen]?.question : undefined;
  if (!question) return { ok: false, error: "Unknown step." };

  const parsed = validateQuestion(question, value);
  if (!parsed.ok) return { ok: false, error: parsed.error };

  const loaded = await loadOpenStory(token);
  if (!loaded.found) return { ok: false, error: loaded.error, completed: loaded.completed };

  const { app, story } = loaded.found;
  const { error } = await getAdminClient()
    .from("story_answers")
    .upsert(
      {
        application_id: app.id,
        answers: { ...(story?.answers ?? {}), [question.id]: parsed.value },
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

/** Same as createProofUploadUrl, for the founder photo and product image (public bucket). */
export async function createImageUploadUrl(
  token: string,
  kind: ImageKind,
  file: { type: string; size: number },
): Promise<{ ok: true; signedUrl: string; path: string } | { ok: false; error: string }> {
  if (!IMAGE_KINDS.includes(kind)) return { ok: false, error: "Unknown image." };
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

/** Final submit: checks every required answer, saves permissions, marks the story completed. */
export async function finishStory(
  token: string,
  input: {
    screenshotPath: string | null;
    postScreenshotPath: string | null;
    postText: string;
    founderPhotoPath: string | null;
    productImagePath: string | null;
    consent: boolean;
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
  const { screenshotPath, postScreenshotPath, postText, founderPhotoPath, productImagePath, openToVideo } = parsed.data;
  const answers: Answers = { ...(story?.answers ?? {}), q9: postText };
  // Only accept paths we handed out for this application.
  if ([screenshotPath, postScreenshotPath, founderPhotoPath, productImagePath].some((p) => p && !p.startsWith(`${app.id}/`))) {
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
    .update({ questionnaire_completed_at: new Date().toISOString() })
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
        payment_method: formatAnswer(questionById("q29"), answers.q29),
        first_customers_story: app.first_customers_story,
        first_customer_day: answers.q31 ?? "",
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
  const found = SCREENS.find((s) => s.question.id === id)?.question;
  if (!found) throw new Error(`Unknown question ${id}`);
  return found;
}
