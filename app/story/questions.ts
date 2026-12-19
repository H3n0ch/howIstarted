// All questionnaire copy lives here. Edit freely:
// - change a label or mark a question required: just edit it.
// - add a question: give it a new id (never reuse an old id, answers are stored by id).
// - don't ask again what the apply form already has (revenue, tools, channel, time to first payment, how the first customers came).
// - retired ids: q1, q3, q6, q7, q8, q11, q12, q14, q15, q17, q20, q23, q24, q25, q29, q31-q35, q39,
//   q42, q45, q50, q53, q64, q66, and from the interview q4, q5, q10, q13, q16, q18, q21 (labels in RETIRED_QUESTIONS).
// - text questions ask two or three things at once, so the form stays short.
// - every text question is one screen, a `grouped` section (the clicks) is one screen too. The proof step always comes last.
// - the first draft is written from these answers, so every text question asks for a moment, a reason
//   or a doubt, not only a fact. Five text questions is the limit: a long form scares founders away. What is
//   still missing comes later, through the follow-up questions and the interview.
// - a new click or number question that readers should filter by: add it as a named column to
//   the public.story_facts view (latest version: supabase/migrations/20261219140000_ad_answers.sql).

import {
  AD_FORMATS,
  AD_PLATFORMS,
  AUDIENCES,
  CHANNELS,
  CODING_BACKGROUNDS,
  COMMITMENTS,
  CUSTOMER_TYPES,
  FAILED_CHANNELS,
  FIRST_CUSTOMER_TACTICS,
  PAYMENT_METHODS,
  PRICING_MODELS,
  PRONOUNS,
  TEAM_SETUPS,
  TRIAL_MODELS,
  VIDEO_FORMATS,
  VIDEO_RESULTS,
  WORKPLACES,
  type Option,
} from "../lib/taxonomy";

/**
 * text: free text. money: a USD amount ("49" or "9.99"). number: a whole number ("900").
 * choice: one value of `options`. multi: several values, stored as "reddit,seo".
 * link: one web address, stored with https://.
 * mix: share per option, stored as "reddit:60,seo:40" (see format.ts).
 */
export type QuestionKind = "text" | "money" | "number" | "choice" | "multi" | "mix" | "link";

export type Question = {
  id: string;
  label: string;
  kind?: QuestionKind;
  required?: boolean;
  placeholder?: string;
  hint?: string;
  /** Text only: what a good answer covers, listed under the question. */
  prompts?: readonly string[];
  /** Text only: shown once when the answer is much shorter than goodWords. A second click on Next moves on. */
  nudge?: string;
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
  /** All questions on one screen. For clicks and numbers, not for text questions. */
  grouped?: boolean;
  questions: Question[];
};

export const STORY_INTRO =
  "About 12 minutes. Five short stories, then four pages of quick clicks. Notes are fine, we write the article. Dictating on your phone works great.";

export const STORY_THANKS = "Your story is in. We'll send you a preview of your article within 48 hours.";
export const STORY_THANKS_NOTE = "If a detail is missing, we may email you a few short questions first.";

export const STORY_SECTIONS: Section[] = [
  {
    id: "you",
    title: "You and the idea",
    questions: [
      // The article opens with this place, so the reader can picture the founder there.
      {
        id: "q68",
        label: "Where do you work from, and what does a normal day look like?",
        required: true,
        rows: 5,
        goodWords: 40,
        prompts: [
          "The city, and the exact spot: desk, café, kitchen table, beach bar",
          "What do you see when you look up from the laptop?",
          "Your day, roughly: when you start, what you do, when you stop",
        ],
        nudge: "What do you see when you look up from your laptop?",
        placeholder:
          "e.g. A café in Canggu, Bali, the corner table next to the only socket. Scooters outside, iced coffee. I answer customers until 11, build until 3, then I go surfing.",
      },
      {
        id: "q49",
        label: "Who are you, and where did the idea come from?",
        required: true,
        rows: 6,
        goodWords: 70,
        prompts: [
          "Your age and what you did before",
          "The moment the idea came: what were you doing, what annoyed you?",
          "The first version: how did you build it, and how long did it take?",
        ],
        nudge: "What were you doing at the moment the idea came? One or two sentences are enough.",
        placeholder:
          "e.g. Ex-bartender, 31. I kept doing invoices by hand for friends with small shops and thought: this should be one click. Built it in 3 weekends with Lovable.",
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
        label: "How did you get your first paying customer? Add what's missing.",
        required: true,
        rows: 8,
        goodWords: 90,
        showApplicationStory: true,
        prompts: [
          "The exact words of the post or message, and how many followers you had",
          "What happened in the days after, until someone paid",
          "Where were you when the first payment came in, and who did you tell?",
        ],
        nudge: "Walk us through it step by step: what did you write, who replied, and how did that turn into a payment?",
        placeholder:
          "e.g. Posted a demo GIF in r/smallbusiness, I had 0 followers. 40 comments, 12 DMs. The post got removed, so I reposted it as a question. 3 days later the first one paid $9. I was on the train and called my sister.",
      },
    ],
  },
  {
    id: "today",
    title: "Growth and today",
    questions: [
      {
        id: "q52",
        label: "How did you get from that first customer to today?",
        required: true,
        rows: 8,
        goodWords: 90,
        prompts: [
          "The steps in between, with rough months and numbers",
          "What worked best, and how exactly do you do it?",
          "The one decision that changed the most, and why you made it",
        ],
        nudge: "What worked best, and how exactly do you do it?",
        placeholder:
          "e.g. March: 10 customers, all from Reddit. In May I started posting one short demo a day on TikTok, the ninth got 200K views and brought 60 customers. In July I doubled the price, nobody left.",
      },
    ],
  },
  {
    id: "advice",
    title: "What you learned",
    questions: [
      {
        id: "q65",
        label: "What went wrong, and what would you tell someone who hasn't built anything yet?",
        required: true,
        rows: 6,
        goodWords: 60,
        prompts: [
          "Something you were sure would work and didn't",
          "When were you closest to stopping, and what made you continue?",
          "What should a beginner do this weekend?",
        ],
        nudge: "When were you closest to stopping, and what made you continue?",
        placeholder:
          "e.g. I prepared a launch for two weeks and got 3 upvotes. I didn't open the laptop for four days. Then a user emailed me a bug, and I thought: someone is actually using this. My advice: show it to ten people before you build more.",
      },
    ],
  },
  {
    id: "clicks-you",
    title: "Quick clicks: you and your customers",
    intro: "The writing is done. Four pages of quick clicks left.",
    grouped: true,
    questions: [
      {
        id: "q70",
        label: "What does your product do, in one or two sentences?",
        required: true,
        rows: 2,
        placeholder: "e.g. It turns a photo of a receipt into a finished invoice, for small shops without an accountant.",
      },
      {
        id: "q67",
        kind: "choice",
        label: "How should we refer to you?",
        hint: "You tell the story yourself, as \"I\". We need this for the title and the preview.",
        required: true,
        options: PRONOUNS,
      },
      {
        id: "q38",
        kind: "choice",
        label: "Could you code before you built this?",
        required: true,
        options: CODING_BACKGROUNDS,
      },
      { id: "q69", kind: "choice", label: "Where do you work most days?", required: true, options: WORKPLACES },
      {
        id: "q37",
        kind: "choice",
        label: "Who are your customers?",
        hint: "The people who use what you built. Pick the group most of them belong to.",
        required: true,
        options: AUDIENCES,
      },
      { id: "q40", kind: "choice", label: "Who pays you?", required: true, options: CUSTOMER_TYPES },
      { id: "q46", kind: "choice", label: "Who built it?", required: true, options: TEAM_SETUPS },
    ],
  },
  {
    id: "clicks-business",
    title: "Quick clicks: price and channels",
    grouped: true,
    questions: [
      { id: "q28", kind: "money", label: "What was the first price you charged?", required: true, placeholder: "49" },
      {
        id: "q43",
        kind: "money",
        label: "What is your main price today?",
        hint: "Same as the first one? Just enter it again.",
        required: true,
        placeholder: "79",
      },
      { id: "q41", kind: "choice", label: "How do you charge?", required: true, options: PRICING_MODELS },
      { id: "q44", kind: "number", label: "How many paying customers do you have today?", required: true, placeholder: "120" },
      {
        id: "q47",
        kind: "money",
        label: "Roughly how much did you spend before the first dollar came in?",
        hint: "Tools, hosting, domain, ads. A guess is fine, 0 too.",
        placeholder: "40",
      },
      {
        id: "q71",
        kind: "money",
        label: "Roughly what does it cost you to run per month?",
        hint: "Hosting, AI, tools, ads, help. Without your own salary.",
        placeholder: "60",
      },
      {
        id: "q36",
        kind: "choice",
        label: "What got you the first customer?",
        required: true,
        options: FIRST_CUSTOMER_TACTICS,
      },
      // The tactic in one line, next to the long story in q51: short enough to list and compare across stories.
      {
        id: "q78",
        label: "What exactly did you do to get the first customer? One concrete step.",
        hint: "One sentence someone else could copy.",
        required: true,
        rows: 2,
        placeholder: "e.g. Answered a question in r/freelance about late invoices, then sent the person a free test link by DM.",
      },
      {
        id: "q48",
        kind: "multi",
        label: "Which channels did you try that brought nothing?",
        hint: "Pick all that apply. It saves others the detour.",
        required: true,
        options: FAILED_CHANNELS,
      },
      {
        id: "q30",
        kind: "mix",
        label: "Where do your customers come from today?",
        hint: "Pick the channels, then drag to a rough share. Guesses are fine.",
        options: CHANNELS,
      },
      {
        id: "q79",
        kind: "multi",
        label: "Where have you run paid ads?",
        hint: "Pick all that apply. Small tests count too.",
        options: AD_PLATFORMS,
      },
      {
        id: "q80",
        kind: "choice",
        label: "Were your ads with video or without?",
        hint: "No paid ads so far? Just skip this one.",
        options: AD_FORMATS,
      },
    ],
  },
  {
    id: "clicks-video",
    title: "Quick clicks: video",
    grouped: true,
    questions: [
      {
        id: "q75",
        kind: "multi",
        label: "Which videos have you made to get customers?",
        hint: "Pick all that apply. Short clips count too.",
        required: true,
        options: VIDEO_FORMATS,
      },
      {
        id: "q76",
        kind: "choice",
        label: "What did your videos bring?",
        hint: "No videos so far? Just skip this one.",
        options: VIDEO_RESULTS,
      },
      {
        id: "q77",
        kind: "link",
        label: "Link to your best video",
        hint: "The one that brought customers, or a product demo. YouTube, TikTok, Instagram, Loom, anything public. We may link to it in your story.",
        placeholder: "https://www.youtube.com/watch?v=…",
      },
    ],
  },
  {
    id: "tips",
    title: "Tools and tips",
    intro: "All optional, a few words are enough.",
    grouped: true,
    questions: [
      {
        id: "q72",
        label: "Which tools do you use every week, and what for?",
        rows: 3,
        placeholder: "e.g. Cursor for the code, Claude for support answers, Stripe for payments, Tally for feedback.",
      },
      {
        id: "q73",
        label: "Which book, podcast, video or person helped you most?",
        rows: 2,
        placeholder: "e.g. The Mom Test. After it I stopped asking people if they like my idea.",
      },
      {
        id: "q74",
        label: "Are you looking for someone right now?",
        hint: "A freelancer, a co-founder, a first employee. We mention it in your story.",
        rows: 2,
        placeholder: "e.g. A freelance designer for about 5 hours a week.",
      },
    ],
  },
];

export type Screen = { section: Section; questions: Question[]; first: boolean };

/** One screen per text question, one per grouped section, in order. The proof step comes after the last one. */
export const SCREENS: Screen[] = STORY_SECTIONS.flatMap((section) =>
  section.grouped
    ? [{ section, questions: section.questions, first: true }]
    : section.questions.map((question, i) => ({ section, questions: [question], first: i === 0 })),
);

/** Every question still asked in the form, by id. */
export const FORM_QUESTIONS: Question[] = SCREENS.flatMap((s) => s.questions);

/**
 * Questions the form no longer asks. Kept so answers given before the change still show
 * up in the admin and in the article material.
 */
export const RETIRED_QUESTIONS: Question[] = [
  { id: "q50", label: "How did you build the first version? Which AI tools, how long did it take, and what did it cost?" },
  { id: "q64", label: "The first payment: where were you, what was on your screen, and what did you do next?" },
  { id: "q66", label: "What do you do differently from what most people building with AI tell each other to do?" },
  {
    id: "q53",
    label:
      "What would you tell someone who hasn't built anything yet? And if you lost everything tomorrow, what would you do on day one?",
  },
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
  { id: "q45", kind: "choice", label: "Is it a side project or full-time?", options: COMMITMENTS },
  { id: "q4", label: "How did you know people would pay for it, before you built it?" },
  { id: "q5", label: "How long did the first version take?" },
  { id: "q10", label: "How many attempts or rejections came before the first yes?" },
  { id: "q13", label: "How did it feel when the first money came in?" },
  { id: "q16", label: "What was the hardest moment, and did you almost quit?" },
  { id: "q18", label: "What surprised you most along the way?" },
  { id: "q21", label: "One piece of advice for someone who just built something and has no customers yet." },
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
 * The form already asks for the main scenes and reasons in writing, enough to write the article.
 * Live, the host goes deeper into the same moments, reasons, doubts and principles. `hint` is the host's probe when the answer
 * stays general. Ask for a moment, not a judgment ("what was on your screen", not "how did it feel").
 */
export const INTERVIEW_QUESTIONS: Question[] = [
  // The person
  { id: "q2", label: "What were you doing before? How did you learn to build?", hint: "What did a normal Tuesday look like back then? What annoyed you about it?" },
  { id: "q54", label: "Where are you right now, and what did today look like until this call?", hint: "Why that place? Who around you knows what you do?" },
  // Reasons
  { id: "q55", label: "Take me to the moment you decided to build this and not something else. What else was on the table?", hint: "What made you think anyone would pay for it?" },
  { id: "q56", label: "Who did you tell about it at the start, and who did you not tell?", hint: "Why not? What did the first person say?" },
  // Scenes
  { id: "q57", label: "The day you first showed it to strangers: walk me through it, hour by hour.", hint: "What did you expect? How often did you refresh the page?" },
  { id: "q58", label: "The first payment: where were you, and what was on your screen?", hint: "What did you do in the ten minutes after? Who did you tell first?" },
  { id: "q26", label: "Share your screen: show us the post, the DM thread, the first payment. Walk through it.", hint: "Read the message out loud. Why did you word it like that?" },
  // Doubt
  { id: "q59", label: "Tell me about something you were sure would work and that brought nothing.", hint: "What did you think that evening? What did you do the next morning?" },
  { id: "q60", label: "When were you closest to stopping, and what made you open the laptop again?", hint: "What would have had to happen for you to really quit?" },
  // Decisions and principles
  { id: "q61", label: "Which decision changed the most, and what would have happened without it?", hint: "What did you give up for it? Would you decide faster today?" },
  { id: "q62", label: "What do you do differently from what most people building with AI tell each other to do?", hint: "Where did you learn that the hard way?" },
  // For the reader
  { id: "q27", label: "If a reader copied exactly what you did tomorrow, where would it go wrong for them?", hint: "What did you have that they don't?" },
  { id: "q63", label: "Someone is watching this who has never built anything. What should they do this weekend?", hint: "And what should they not waste time on?" },
  { id: "q19", label: "What's next?", hint: "What would you still do if it never grew beyond today?" },
];

export const PROOF_STEP = {
  title: "Proof and permission",
  postScreenshot: {
    label: "A screenshot of the post, DM or email that got your first customer. Private, we quote from it.",
    hint: "Image or PDF (PDF max 5 MB).",
  },
  postTextLabel: "Or paste the text of it here (optional).",
  founderPhoto: {
    label: "A photo of you (optional). Shown with your story.",
    hint: "PNG, JPG or WebP. A clear face works best.",
  },
  workspacePhoto: {
    label: "A photo of the place you work from (optional). Shown at the start of your article.",
    hint: "PNG, JPG or WebP. Landscape works best. No other people's faces and nothing private on the screen, please.",
  },
  productImage: {
    label: "An image of your product (optional). Shown in your article and as its preview picture. A screenshot of the app or the landing page is perfect.",
    hint: "PNG, JPG or WebP. Landscape works best.",
  },
  screenshot: {
    id: "q22",
    label: "A revenue screenshot (Stripe, Gumroad etc.) gets your article a \"Revenue verified\" badge.",
    hint: "Black out customer names, emails and anything else private first. Readers only see the badge, never the screenshot. Image or PDF (PDF max 5 MB).",
  },
  /** Keep in step with sections 1 and 2 of app/terms/page.tsx. */
  consentLabel:
    "I grant Pinned a non-exclusive, worldwide, perpetual, royalty-free license to publish, edit, translate and reuse my answers, figures, quotes, images, video and audio in any media, including commercial use. This includes showing them with my name and product in a searchable database that readers may pay for, and aggregated, anonymized analysis. Revenue I keep private, my email address and my proof screenshots are never shown. My story is written in the first person from my answers. I get the text by email and have 7 days to ask for changes; if I don't reply, it may be published as sent. I confirm the figures I share are accurate to my knowledge.",
  privacyLabel: "I agree to the",
  revenuePublicLabel: "Show my monthly revenue in the published story.",
  revenuePublicHint:
    "Untick to keep it private. We still verify it, and it only goes into anonymous totals, never with your name or product.",
  videoLabel: "I'm open to a 30 min video interview.",
};

/** Text and click screens + the final proof step. */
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

/** Founder photo, workspace photo and product image: public on the article, so only formats every browser shows. */
export const IMAGE_MAX_BYTES = 5 * 1024 * 1024;
export const IMAGE_MIME_TYPES: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
};
export const PROOF_KINDS = ["revenue", "post"] as const;
export type ProofKind = (typeof PROOF_KINDS)[number];

export const IMAGE_KINDS = ["founder", "workspace", "product"] as const;
export type ImageKind = (typeof IMAGE_KINDS)[number];
/** Plus "section": the pictures for single article sections (lib/section-images.ts). */
export const IMAGE_UPLOAD_KINDS = [...IMAGE_KINDS, "section"] as const;
export type ImageUploadKind = (typeof IMAGE_UPLOAD_KINDS)[number];
