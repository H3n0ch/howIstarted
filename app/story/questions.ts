// All questionnaire copy lives here. Edit freely:
// - change a label or mark a question required: just edit it.
// - add a question: give it a new id (never reuse an old id, answers are stored by id).
// - don't ask again what the apply form already has (revenue, tools, channel, time to first payment, how the first customers came).
// - retired ids: q1, q3, q6, q7, q8, q11, q12, q14, q15, q17, q20, q23, q24, q25, q29, q31-q35, q39,
//   q42, q43, q45-q47 (labels in RETIRED_QUESTIONS).
// - text questions ask two or three things at once, so the form stays short.
// - every question is one screen. The proof step always comes last.
// - keep it short: five text questions, clicks for numbers and choices.
// - a new click or number question that readers should filter by: add it as a named column to
//   the public.story_facts view (supabase/migrations/20261211130000_story_facts_view.sql).

import {
  AUDIENCES,
  CHANNELS,
  CODING_BACKGROUNDS,
  COMMITMENTS,
  CUSTOMER_TYPES,
  FAILED_CHANNELS,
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
  /** Text only: the word count where an answer starts to make a good article section. */
  goodWords?: number;
  options?: readonly Option[];
  /** Shows the founder's own apply-form story above the question, so they add to it instead of repeating it. */
  showApplicationStory?: boolean;
};

export type Section = {
  id: string;
  title: string;
  /** Shown on the first screen of the section. */
  intro?: string;
  questions: Question[];
};

export const STORY_INTRO =
  "About 10 minutes. Five short stories, the rest are single clicks. Bullet points are fine.";

export const STORY_THANKS = "Your story is in. We'll send you a preview of your article within 48 hours.";

export const STORY_SECTIONS: Section[] = [
  {
    id: "you",
    title: "You and the idea",
    intro: "Bullet points are fine, we'll turn it into an article. Specific beats polished.",
    questions: [
      {
        id: "q49",
        label: "Who are you, where do you work from, and where did the idea come from?",
        required: true,
        rows: 6,
        goodWords: 80,
        placeholder:
          "e.g. Ex-bartender, 31, working from a café in Lisbon. I kept doing invoices by hand for friends with small shops and thought: this should be one click.",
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
    id: "build",
    title: "Building it",
    questions: [
      {
        id: "q50",
        label: "How did you build the first version? Which AI tools, how long did it take, and what did it cost?",
        required: true,
        rows: 6,
        goodWords: 60,
        placeholder: "e.g. 3 weekends with Lovable and Supabase, about $40 for hosting and the domain.",
      },
    ],
  },
  {
    id: "first-customer",
    title: "The first customer",
    intro: "The part readers care about most. Every detail helps.",
    questions: [
      {
        id: "q51",
        label:
          "Fill in what's missing: the exact post or message, how many followers you had, what happened in the days after, and what almost stopped you.",
        required: true,
        rows: 9,
        goodWords: 120,
        showApplicationStory: true,
        placeholder:
          "e.g. Posted a demo GIF in r/smallbusiness, I had 0 followers. 40 comments, 12 DMs. The post got removed, so I reposted it as a question. 3 days later the first one paid $9.",
      },
      { id: "q28", kind: "money", label: "What was the first price you charged?", required: true, placeholder: "49" },
      {
        id: "q36",
        kind: "choice",
        label: "What got you the first customer?",
        required: true,
        options: FIRST_CUSTOMER_TACTICS,
      },
      {
        id: "q48",
        kind: "multi",
        label: "Which channels did you try that brought nothing?",
        hint: "Pick all that apply. It saves others the detour.",
        required: true,
        options: FAILED_CHANNELS,
      },
    ],
  },
  {
    id: "today",
    title: "Growth and today",
    questions: [
      {
        id: "q52",
        label: "How did you get from that first customer to today? What worked best?",
        required: true,
        rows: 7,
        goodWords: 80,
      },
      { id: "q44", kind: "number", label: "How many paying customers do you have today?", required: true, placeholder: "120" },
      { id: "q41", kind: "choice", label: "How do you charge?", required: true, options: PRICING_MODELS },
      { id: "q40", kind: "choice", label: "Who pays you?", required: true, options: CUSTOMER_TYPES },
      {
        id: "q30",
        kind: "mix",
        label: "Where do your customers come from today?",
        hint: "Pick the channels, then drag to a rough share. Guesses are fine.",
        options: CHANNELS,
      },
    ],
  },
  {
    id: "advice",
    title: "Your advice",
    questions: [
      {
        id: "q53",
        label:
          "What would you tell someone who hasn't built anything yet? And if you lost everything tomorrow, what would you do on day one?",
        rows: 5,
        goodWords: 50,
      },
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
  { id: "q29", kind: "choice", label: "How did your first customer pay?", options: PAYMENT_METHODS },
  { id: "q1", label: "In one or two sentences: who are you, and what does your product do?" },
  { id: "q11", label: "What did you try that didn't work at all?" },
  {
    id: "q31",
    label:
      "Take us back to the day you got your first paying customer. Where did you post or reach out, what happened next, and how did they end up paying?",
  },
  { id: "q32", label: "What almost stopped you, and how did you get past it?" },
  { id: "q33", label: "How did you get from that first customer to 10? And from 10 to where you are now?" },
  { id: "q34", label: "If you lost everything tomorrow, what would you do on day one to get the first customer back?" },
  { id: "q35", label: "How did you build the first version, and how long did it take?" },
  { id: "q39", kind: "number", label: "How many followers did you have when you first posted about it?" },
  { id: "q42", kind: "choice", label: "How do new customers start?", options: TRIAL_MODELS },
  { id: "q43", kind: "money", label: "What is your main price today?" },
  { id: "q45", kind: "choice", label: "Is it a side project or full-time?", options: COMMITMENTS },
  { id: "q46", kind: "choice", label: "Who built it?", options: TEAM_SETUPS },
  { id: "q47", kind: "money", label: "Roughly how much did you spend before the first dollar came in?" },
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
    label: "An image of your product (optional). This becomes the cover of your article. A screenshot of the app or the landing page is perfect.",
    hint: "PNG, JPG or WebP, max 5 MB. Landscape works best.",
  },
  screenshot: {
    id: "q22",
    label: "A revenue screenshot (Stripe, Gumroad etc.) gets your article a \"Revenue verified\" badge.",
    hint: "Black out customer names, emails and anything else private first. Readers only see the badge, never the screenshot. Image or PDF, max 5 MB.",
  },
  /** Keep in step with section 2 of app/terms/page.tsx. */
  consentLabel:
    "I grant How I Started a non-exclusive, worldwide, perpetual, royalty-free license to publish, edit, translate and reuse my answers, quotes, images, video and audio in any media, including commercial use and aggregated, anonymized analysis of the data I provide. I confirm the figures I share are accurate to my knowledge.",
  privacyLabel: "I agree to the",
  revenuePublicLabel: "Show my monthly revenue in the published story.",
  revenuePublicHint:
    "Untick to keep it private. We still verify it, and it only goes into anonymous totals, never with your name or product.",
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
