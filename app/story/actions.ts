"use server";

import { randomUUID } from "node:crypto";
import { getAdminClient } from "../lib/supabase";
import { getStoryByToken, PROOF_BUCKET } from "../lib/story";
import { sendStoryCompletedEmail } from "../lib/email";
import { PROOF_MAX_BYTES, PROOF_MIME_TYPES, STORY_SECTIONS, TOTAL_STEPS } from "./questions";
import { finishSchema, firstIncompleteSection, validateSection, type FieldErrors } from "./schema";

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

/** Validates one section and merges it into story_answers. Called on every "Save and continue". */
export async function saveStoryStep(token: string, step: number, values: unknown): Promise<StepResult> {
  const section = Number.isInteger(step) ? STORY_SECTIONS[step] : undefined;
  if (!section) return { ok: false, error: "Unknown step." };

  const loaded = await loadOpenStory(token);
  if (!loaded.found) return { ok: false, error: loaded.error, completed: loaded.completed };

  const parsed = validateSection(section, values);
  if (!parsed.ok) return { ok: false, error: "Please fill in the fields marked with *.", fieldErrors: parsed.fieldErrors };

  const { app, story } = loaded.found;
  const { error } = await getAdminClient()
    .from("story_answers")
    .upsert(
      {
        application_id: app.id,
        answers: { ...(story?.answers ?? {}), ...parsed.data },
        current_step: Math.min(Math.max(story?.current_step ?? 0, step + 1), TOTAL_STEPS - 1),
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
  file: { type: string; size: number },
): Promise<{ ok: true; signedUrl: string; path: string } | { ok: false; error: string }> {
  const ext = PROOF_MIME_TYPES[file?.type];
  if (!ext) return { ok: false, error: "Please upload an image (PNG, JPG, WebP, GIF, HEIC) or a PDF." };
  if (!(file.size > 0) || file.size > PROOF_MAX_BYTES) return { ok: false, error: "The file must be 5 MB or smaller." };

  const loaded = await loadOpenStory(token);
  if (!loaded.found) return { ok: false, error: loaded.error };

  const path = `${loaded.found.app.id}/${randomUUID()}.${ext}`;
  const { data, error } = await getAdminClient().storage.from(PROOF_BUCKET).createSignedUploadUrl(path);
  if (error || !data) {
    console.error("[story] signed upload url failed:", error);
    return { ok: false, error: "Upload is not available right now. You can skip it." };
  }
  return { ok: true, signedUrl: data.signedUrl, path };
}

/** Final submit: checks every required answer, saves permissions, marks the story completed. */
export async function finishStory(
  token: string,
  input: { screenshotPath: string | null; consent: boolean; openToVideo: boolean },
): Promise<StepResult> {
  const loaded = await loadOpenStory(token);
  if (!loaded.found) return { ok: false, error: loaded.error, completed: loaded.completed };
  const { app, story } = loaded.found;

  const answers = story?.answers ?? {};
  const missing = firstIncompleteSection(answers);
  if (missing !== -1) {
    return {
      ok: false,
      step: missing,
      error: `Some required answers in "${STORY_SECTIONS[missing].title}" are missing.`,
    };
  }

  const parsed = finishSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Please check the form." };
  }
  const { screenshotPath, openToVideo } = parsed.data;
  // Only accept paths we handed out for this application.
  if (screenshotPath && !screenshotPath.startsWith(`${app.id}/`)) {
    return { ok: false, error: "The upload does not belong to this story. Please upload again." };
  }

  const db = getAdminClient();
  const { error: saveError } = await db.from("story_answers").upsert(
    {
      application_id: app.id,
      answers,
      current_step: TOTAL_STEPS - 1,
      revenue_screenshot_path: screenshotPath ?? story?.revenue_screenshot_path ?? null,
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
        team: answers.q17 ?? "",
        first_customers_story: app.first_customers_story,
        q9: answers.q9 ?? "",
        open_to_video: openToVideo,
      });
    } catch (e) {
      console.error("[story] admin email failed (non-fatal):", e);
    }
  }
  return { ok: true };
}
