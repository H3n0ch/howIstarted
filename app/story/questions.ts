// All questionnaire copy lives here. Edit freely:
// - change a label or mark a question required: just edit it.
// - add a question: give it a new id (never reuse an old id, answers are stored by id).
// - don't ask again what the apply form already has (revenue, tools, channel, time to first payment, how the first customers came).
// - retired ids: q3, q6, q7, q8, q12, q14, q15, q17, q20, q23, q24, q25 (labels in RETIRED_QUESTIONS).
// - every question is one screen. The proof step always comes last.
// - keep it short: clicks for numbers and choices, typing only for the story.

import {
  AUDIENCES,
  CHANNELS,
  CODING_BACKGROUNDS,
  COMMITMENTS,
  CUSTOMER_TYPES,
  FIRST_CUSTOMER_TACTICS,
  PAYMENT_METHODS,
  PRICING_MODELS,
  TEAM_SETUPS,
  TRIAL_MODELS,
  type Option,
} from "../lib/taxonomy";

/**
 * text: free text. money: a USD amount ("49" or "9.99"). number: a whole number ("900").
 * choice: one value of `options`. multi: several values, stored as "reddit,seo".
 * mix: share per option, stored as "reddit:60,seo:40" (see format.ts).
 */
export type QuestionKind = "text" | "money" | "number" | "choice" | "multi" | "mix";

export type Question = {
  id: string;
  label: string;
  kind?: QuestionKind;
  required?: boolean;
  placeholder?: string;
  hint?: string;
  rows?: number;
  options?: readonly Option[];
};

export type Section = {
  id: string;
  title: string;
  /** Shown on the first screen of the section. */
  intro?: string;
  questions: Question[];
};

export const STORY_INTRO =
  "About 10 minutes. One question at a time, most of them a single click. Only the first-customer story needs real typing.";

export const STORY_THANKS = "Your story is in. We'll send you a preview of your article within 48 hours.";

export const STORY_SECTIONS: Section[] = [
  {
    id: "warm-up",
    title: "Warm-up",
    intro: "Quick ones first. Mostly clicks.",
    questions: [
      { id: "q28", kind: "money", label: "What was the first price you charged?", required: true, placeholder: "49" },
      {
        id: "q29",
        kind: "choice",
        label: "How did your first customer pay?",
        required: true,
        options: PAYMENT_METHODS,
      },
      {
        id: "q36",
        kind: "choice",
        label: "What got you the first customer?",
        required: true,
        options: FIRST_CUSTOMER_TACTICS,
      },
      {
        id: "q39",
        kind: "number",
        label: "How many followers did you have when you first posted about it?",
        hint: "All accounts together, roughly. 0 is a great answer, readers want to know it works without an audience.",
        placeholder: "0",
      },
      {
        id: "q38",
        kind: "choice",
        label: "Could you code before you built this?",
        required: true,
        options: CODING_BACKGROUNDS,
      },
      { id: "q37", kind: "choice", label: "Who is it for?", required: true, options: AUDIENCES },
    ],
  },
  {
    id: "story",
    title: "The story",
    intro: "Bullet points are fine, we'll turn it into an article. Specific beats polished.",
    questions: [
      {
        id: "q31",
        label:
          "Take us back to the day you got your first paying customer. Where did you post or reach out, what happened next, and how did they end up paying?",
        required: true,
        rows: 9,
        placeholder:
          "e.g. Posted a demo GIF in r/smallbusiness on a Tuesday morning. 40 comments, 12 DMs. I replied to each with a free trial link, 3 days later the first one paid $9 through Stripe.",
      },
      {
        id: "q32",
        label: "What almost stopped you, and how did you get past it?",
        rows: 6,
        placeholder: "e.g. the post got removed for self-promotion, so I rewrote it as a question and only linked in the comments.",
      },
      {
        id: "q33",
        label: "How did you get from that first customer to 10? And from 10 to where you are now?",
        rows: 7,
      },
      {
        id: "q34",
        label: "If you lost everything tomorrow, what would you do on day one to get the first customer back?",
        rows: 5,
      },
    ],
  },
  {
    id: "facts",
    title: "Quick facts",
    intro: "Back to clicks. These let readers find stories like yours.",
    questions: [
      { id: "q40", kind: "choice", label: "Who pays you?", required: true, options: CUSTOMER_TYPES },
      { id: "q41", kind: "choice", label: "How do you charge?", required: true, options: PRICING_MODELS },
      { id: "q42", kind: "choice", label: "How do new customers start?", required: true, options: TRIAL_MODELS },
      {
        id: "q43",
        kind: "money",
        label: "What is your main price today?",
        hint: "Per month for a subscription. Skip if it hasn't changed.",
        placeholder: "29",
      },
      { id: "q44", kind: "number", label: "How many paying customers do you have today?", placeholder: "120" },
      {
        id: "q30",
        kind: "mix",
        label: "Where do your customers come from today?",
        hint: "Pick the channels, then drag to a rough share. Guesses are fine.",
        options: CHANNELS,
      },
      {
        id: "q48",
        kind: "multi",
        label: "Which channels did you try that brought nothing?",
        hint: "Pick all that apply.",
        options: CHANNELS,
      },
      { id: "q45", kind: "choice", label: "Is it a side project or full-time?", required: true, options: COMMITMENTS },
      { id: "q46", kind: "choice", label: "Who built it?", required: true, options: TEAM_SETUPS },
      {
        id: "q47",
        kind: "money",
        label: "Roughly how much did you spend before the first dollar came in?",
        hint: "Tools, hosting, domain, ads. 0 is fine.",
        placeholder: "40",
      },
    ],
  },
  {
    id: "extras",
    title: "A few extras",
    intro: "All optional. Skip whatever you like.",
    questions: [
      { id: "q1", label: "In one or two sentences: who are you, and what does your product do?", rows: 3 },
      {
        id: "q35",
        label: "How did you build the first version, and how long did it take?",
        rows: 3,
        placeholder: "e.g. 3 weekends with Cursor and Supabase, about $40 for hosting and the domain.",
      },
      { id: "q11", label: "What did you try that didn't work at all?", rows: 4 },
    ],
  },
];

export type Screen = { section: Section; sectionIndex: number; question: Question; first: boolean };

/** One screen per question, in order. The proof step comes after the last one. */
export const SCREENS: Screen[] = STORY_SECTIONS.flatMap((section, sectionIndex) =>
  section.questions.map((question, i) => ({ section, sectionIndex, question, first: i === 0 })),
);

/** Every question still asked in the form, by id. */
export const FORM_QUESTIONS: Question[] = SCREENS.map((s) => s.question);

/**
 * Questions the form no longer asks. Kept so answers given before the change still show
 * up in the admin and in the article material.
 */
export const RETIRED_QUESTIONS: Question[] = [
  { id: "q3", label: "Where did the idea come from?" },
  { id: "q6", label: "What role did AI play in building it?" },
  { id: "q12", label: "How much did your first customer pay?" },
  { id: "q14", label: "How did you go from 1 to 10 customers? And from 10 to 100?" },
  { id: "q15", label: "Which channel brings most customers today?" },
  { id: "q17", label: "How many people work on it today?" },
  { id: "q20", label: "If you started again tomorrow with zero customers, what would you do on day one?" },
  { id: "q23", label: "How much time and money did you put in before the first dollar came back?" },
  { id: "q24", label: "How exactly did you get your first customer? Step by step." },
  { id: "q25", label: "What got in the way, and how did you get around it?" },
];

/** Pasted on the proof step next to the post screenshot. */
export const POST_TEXT_QUESTION: Question = {
  id: "q9",
  label: "The post, message or email that got the first customer",
  rows: 5,
};

/**
 * Asked live in the video interview, not in the form: these answers are better spontaneous
 * than written up in advance. Shown to the admin on the story page as an interview guide.
 * Ids match the old form questions, so answers given before the change still show up there.
 */
export const INTERVIEW_QUESTIONS: Question[] = [
  { id: "q2", label: "What were you doing before? How did you learn to build?" },
  { id: "q4", label: "How did you know people would pay for it, before you built it?" },
  { id: "q5", label: "How long did the first version take?" },
  { id: "q10", label: "How many attempts or rejections came before the first yes?" },
  { id: "q13", label: "How did it feel when the first money came in?" },
  { id: "q16", label: "What was the hardest moment, and did you almost quit?" },
  { id: "q18", label: "What surprised you most along the way?" },
  { id: "q19", label: "What's next?" },
  { id: "q21", label: "One piece of advice for someone who just built something and has no customers yet." },
  { id: "q26", label: "Share your screen: show us the post, the DM thread, the first payment. Walk through it." },
  { id: "q27", label: "If a reader copied exactly what you did tomorrow, where would it go wrong for them?" },
];

export const PROOF_STEP = {
  title: "Proof and permission",
  postScreenshot: {
    label: "A screenshot of the post, DM or email that got your first customer. Private, we quote from it.",
    hint: "Image or PDF, max 5 MB.",
  },
  postTextLabel: "Or paste the text of it here (optional).",
  founderPhoto: {
    label: "A photo of you (optional). Shown with your story.",
    hint: "PNG, JPG or WebP, max 5 MB. A clear face works best.",
  },
  productImage: {
    label: "An image of your product (optional). A screenshot of the app or the landing page is perfect.",
    hint: "PNG, JPG or WebP, max 5 MB. Landscape works best.",
  },
  screenshot: {
    id: "q22",
    label: "Upload a revenue screenshot (Stripe etc.). Private, only for verification.",
    hint: "Image or PDF, max 5 MB.",
  },
  consentLabel: "I agree that How I Started may publish my answers (edited) and the photos I uploaded.",
  videoLabel: "I'm open to a 30 min video interview.",
};

/** Question screens + the final proof step. */
export const TOTAL_STEPS = SCREENS.length + 1;

export const ANSWER_MAX_LENGTH = 6000;

export const PROOF_MAX_BYTES = 5 * 1024 * 1024;
export const PROOF_MIME_TYPES: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/heic": "heic",
  "application/pdf": "pdf",
};

/** Founder photo and product image: public on the article, so only formats every browser shows. */
export const IMAGE_MAX_BYTES = 5 * 1024 * 1024;
export const IMAGE_MIME_TYPES: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
};
export const PROOF_KINDS = ["revenue", "post"] as const;
export type ProofKind = (typeof PROOF_KINDS)[number];

export const IMAGE_KINDS = ["founder", "product"] as const;
export type ImageKind = (typeof IMAGE_KINDS)[number];
