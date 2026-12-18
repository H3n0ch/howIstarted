import { z } from "zod";
import { NONE } from "../lib/taxonomy";
import { parseList, parseMix } from "./format";
import { ANSWER_MAX_LENGTH, SCREENS, type Question } from "./questions";

export type Answers = Record<string, string>;
export type FieldErrors = Record<string, string>;

const MONEY_RE = /^\d{1,7}(\.\d{1,2})?$/;
const NUMBER_RE = /^\d{1,9}$/;

/** Checks one answer against its question. Untrusted input in, a clean string out. */
export function validateQuestion(q: Question, input: unknown): { ok: true; value: string } | { ok: false; error: string } {
  const value = typeof input === "string" ? input.trim() : "";
  if (!value) return q.required ? { ok: false, error: "Please answer this one." } : { ok: true, value: "" };

  switch (q.kind) {
    case "money": {
      const clean = value.replace(/[$,\s]/g, "");
      if (!MONEY_RE.test(clean)) return { ok: false, error: "Please enter an amount in USD, e.g. 49." };
      return { ok: true, value: String(Number(clean)) };
    }
    case "number": {
      // "1,200", "1.200" and "1 200" all mean 1200.
      const clean = value.replace(/[,.\s']/g, "");
      if (!NUMBER_RE.test(clean)) return { ok: false, error: "Please enter a whole number, e.g. 900." };
      return { ok: true, value: String(Number(clean)) };
    }
    case "choice":
      if (!q.options?.some((o) => o.value === value)) return { ok: false, error: "Please pick one of the options." };
      return { ok: true, value };
    case "multi": {
      const picked = parseList(value);
      const known = new Set(q.options?.map((o) => o.value));
      if (picked.length === 0 || new Set(picked).size !== picked.length || picked.some((v) => !known.has(v))) {
        return { ok: false, error: "Please pick from the options." };
      }
      if (picked.includes(NONE) && picked.length > 1) {
        return { ok: false, error: "Please pick either \"none\" or the others, not both." };
      }
      return { ok: true, value: picked.join(",") };
    }
    case "mix": {
      const entries = parseMix(value);
      const known = new Set(q.options?.map((o) => o.value));
      const unique = new Set(entries.map((e) => e.value));
      const total = entries.reduce((sum, e) => sum + e.share, 0);
      if (
        entries.length === 0 ||
        entries.length !== value.split(",").length ||
        unique.size !== entries.length ||
        entries.some((e) => !known.has(e.value) || e.share > 100) ||
        total > 100
      ) {
        return { ok: false, error: "The shares must add up to 100% or less." };
      }
      return { ok: true, value };
    }
    case "link": {
      const error = "Please paste the full link, e.g. https://www.youtube.com/watch?v=…";
      const full = /^[a-z][a-z0-9+.-]*:/i.test(value) ? value : `https://${value}`;
      if (/\s/.test(full) || full.length > 500 || !URL.canParse(full)) return { ok: false, error };
      const url = new URL(full);
      if (!["http:", "https:"].includes(url.protocol) || !url.hostname.includes(".")) return { ok: false, error };
      return { ok: true, value: url.href };
    }
    default: {
      const parsed = z.string().max(ANSWER_MAX_LENGTH).safeParse(value);
      if (!parsed.success) return { ok: false, error: "This answer is too long." };
      return { ok: true, value };
    }
  }
}

export type ScreenCheck = { ok: true; values: Answers } | { ok: false; errors: FieldErrors };

/** Checks all questions of one screen. Only ids of that screen come back, anything else is dropped. */
export function validateScreen(questions: readonly Question[], input: unknown): ScreenCheck {
  const raw = (typeof input === "object" && input !== null ? input : {}) as Record<string, unknown>;
  const values: Answers = {};
  const errors: FieldErrors = {};
  for (const q of questions) {
    const check = validateQuestion(q, raw[q.id]);
    if (check.ok) values[q.id] = check.value;
    else errors[q.id] = check.error;
  }
  return Object.keys(errors).length ? { ok: false, errors } : { ok: true, values };
}

/** First screen whose required answer is missing or invalid, or -1 when everything is there. */
export function firstIncompleteScreen(answers: Answers) {
  return SCREENS.findIndex((s) => !validateScreen(s.questions, answers).ok);
}

export const finishSchema = z.object({
  screenshotPath: z.string().max(300).nullable(),
  postScreenshotPath: z.string().max(300).nullable(),
  postText: z.string().trim().max(ANSWER_MAX_LENGTH, "The pasted text is too long."),
  founderPhotoPath: z.string().max(300).nullable(),
  workspacePhotoPath: z.string().max(300).nullable(),
  productImagePath: z.string().max(300).nullable(),
  consent: z.literal(true, { error: "Please agree so we can publish your story." }),
  privacyConsent: z.literal(true, { error: "Please agree to the privacy policy." }),
  revenuePublic: z.boolean(),
  openToVideo: z.boolean(),
});

export const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
