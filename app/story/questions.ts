// All questionnaire copy lives here. Edit freely:
// - change a label or mark a question required: just edit it.
// - add a question: give it a new id (never reuse an old id, answers are stored by id).
// - don't ask again what the apply form already has (revenue, tools, channel, time to first payment, how the first customers came).
// - retired ids: q7, q8.
// - add a section: add an object to STORY_SECTIONS. The proof step always comes last.
// - keep the form short (2 steps + proof). Story questions belong in INTERVIEW_QUESTIONS.

export type Question = {
  id: string;
  label: string;
  required?: boolean;
  placeholder?: string;
  rows?: number;
};

export type Section = {
  id: string;
  title: string;
  questions: Question[];
};

export const STORY_INTRO =
  "Thanks for applying! Two short steps, about 5 minutes. The best stories get published on How I Started and the strongest ones get invited to a video interview. Be specific: numbers, names of channels, real messages. Specific beats polished.";

export const STORY_THANKS = "Thanks! We read every story. If yours is a fit, we'll reach out.";

export const STORY_SECTIONS: Section[] = [
  {
    id: "product",
    title: "You and your product",
    questions: [
      { id: "q1", label: "Who are you, and what does your product do?", required: true },
      { id: "q3", label: "Where did the idea come from?", required: true },
      { id: "q6", label: "What role did AI play in building it?", rows: 3 },
      { id: "q17", label: "How many people work on it today?", rows: 2, placeholder: "e.g. just me" },
    ],
  },
  {
    id: "first-customers",
    title: "Your first customers",
    questions: [
      { id: "q9", label: "Paste the message or post that got your first customer, if you still have it.", rows: 5 },
      { id: "q12", label: "How much did your first customer pay?", required: true, rows: 2 },
      { id: "q11", label: "What did you try that didn't work at all?", rows: 3 },
      { id: "q15", label: "Which channel brings most customers today?", required: true, rows: 2 },
    ],
  },
];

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
  { id: "q14", label: "How did you go from 1 to 10 customers? And from 10 to 100?" },
  { id: "q16", label: "What was the hardest moment, and did you almost quit?" },
  { id: "q18", label: "What surprised you most along the way?" },
  { id: "q19", label: "What's next?" },
  { id: "q20", label: "If you started again tomorrow with zero customers, what would you do on day one?" },
  { id: "q21", label: "One piece of advice for someone who just built something and has no customers yet." },
];

export const PROOF_STEP = {
  title: "Proof and permission",
  screenshot: {
    id: "q22",
    label: "Upload a revenue screenshot (Stripe etc.). Private, only for verification.",
    hint: "Image or PDF, max 5 MB.",
  },
  consentLabel: "I agree that How I Started may publish my answers (edited).",
  videoLabel: "I'm open to a 30 min video interview.",
};

/** Sections + the final proof step. */
export const TOTAL_STEPS = STORY_SECTIONS.length + 1;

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
