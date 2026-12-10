import { z } from "zod";
import { ANSWER_MAX_LENGTH, STORY_SECTIONS, type Section } from "./questions";

export type Answers = Record<string, string>;
export type FieldErrors = Record<string, string>;

/** Zod schema for one section, built from the question config. */
export function sectionSchema(section: Section) {
  const shape: Record<string, z.ZodType<string>> = {};
  for (const q of section.questions) {
    const base = z.string().trim().max(ANSWER_MAX_LENGTH, "This answer is too long.");
    shape[q.id] = q.required ? base.min(1, "Please answer this one.") : base;
  }
  return z.object(shape);
}

/** Picks the section's keys out of untrusted input, so unknown keys never reach the DB. */
export function pickSection(section: Section, input: unknown): Answers {
  const raw = (input && typeof input === "object" ? input : {}) as Record<string, unknown>;
  return Object.fromEntries(
    section.questions.map((q) => [q.id, typeof raw[q.id] === "string" ? (raw[q.id] as string) : ""]),
  );
}

export function validateSection(section: Section, input: unknown):
  | { ok: true; data: Answers }
  | { ok: false; fieldErrors: FieldErrors } {
  const result = sectionSchema(section).safeParse(pickSection(section, input));
  if (result.success) return { ok: true, data: result.data };
  const fieldErrors: FieldErrors = {};
  for (const issue of result.error.issues) {
    const key = String(issue.path[0] ?? "");
    if (key && !fieldErrors[key]) fieldErrors[key] = issue.message;
  }
  return { ok: false, fieldErrors };
}

/** First section index whose required answers are missing, or -1 when everything is there. */
export function firstIncompleteSection(answers: Answers) {
  return STORY_SECTIONS.findIndex((s) => !validateSection(s, answers).ok);
}

export const finishSchema = z.object({
  screenshotPath: z.string().max(300).nullable(),
  consent: z.literal(true, { error: "Please agree so we can publish your story." }),
  openToVideo: z.boolean(),
});

export const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
