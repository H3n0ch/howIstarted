// Fixed option lists, shared by the apply form, server validation, admin and the
// transcript prompt. Values are stored in the DB: never rename a value, only add new ones
// (labels can change freely). Later the SEO pages (/first-customers/[channel] etc.) use these slugs.

export type Option = { value: string; label: string };

export const PRODUCT_TYPES = [
  { value: "saas", label: "SaaS / web app" },
  { value: "extension", label: "Browser extension" },
  { value: "mobile-app", label: "Mobile app" },
  { value: "service", label: "Service / agency" },
  { value: "info-product", label: "Course, newsletter or info product" },
  { value: "physical-product", label: "Online shop or physical product" },
  { value: "other", label: "Other" },
] as const satisfies readonly Option[];

export const CHANNELS = [
  { value: "reddit", label: "Reddit" },
  { value: "x", label: "X (Twitter)" },
  { value: "linkedin", label: "LinkedIn" },
  { value: "instagram", label: "Instagram" },
  { value: "instagram-reels", label: "Instagram Reels" },
  { value: "tiktok", label: "TikTok" },
  { value: "youtube", label: "YouTube" },
  { value: "youtube-shorts", label: "YouTube Shorts" },
  { value: "facebook", label: "Facebook" },
  { value: "telegram", label: "Telegram" },
  { value: "cold-dm", label: "Cold DMs or emails" },
  { value: "product-hunt", label: "Product Hunt" },
  { value: "seo", label: "SEO / Google" },
  { value: "ai-search", label: "ChatGPT or other AI search" },
  { value: "communities", label: "Communities (Discord, Slack, forums)" },
  { value: "friends-network", label: "Friends and network" },
  { value: "paid-ads", label: "Paid ads" },
  { value: "other", label: "Other" },
] as const satisfies readonly Option[];

/** Multi questions only: the option that rules out all others. */
export const NONE = "none";

/** Channels that brought nothing. "none" is an answer too, so it differs from not answered. answers.q48 */
export const FAILED_CHANNELS = [
  ...CHANNELS,
  { value: NONE, label: "None, the first one worked" },
] as const satisfies readonly Option[];

/** Where they ran paid ads. "none" is an answer too. answers.q79 */
export const AD_PLATFORMS = [
  { value: "google", label: "Google Search" },
  { value: "meta", label: "Facebook or Instagram (Meta)" },
  { value: "tiktok", label: "TikTok" },
  { value: "youtube", label: "YouTube" },
  { value: "reddit", label: "Reddit" },
  { value: "linkedin", label: "LinkedIn" },
  { value: "x", label: "X (Twitter)" },
  { value: "app-stores", label: "App stores" },
  { value: "sponsorships", label: "Newsletter or creator sponsorships" },
  { value: "other", label: "Other" },
  { value: NONE, label: "No paid ads so far" },
] as const satisfies readonly Option[];

/** answers.q80 */
export const AD_FORMATS = [
  { value: "video", label: "With video" },
  { value: "no-video", label: "Without video (image or text)" },
  { value: "both", label: "Both" },
] as const satisfies readonly Option[];

/** Stored as days (midpoint of the range) in applications.days_to_first_customer. */
export const TIME_TO_FIRST_PAYMENT = [
  { value: "4", label: "Less than a week" },
  { value: "17", label: "1 to 4 weeks" },
  { value: "60", label: "1 to 3 months" },
  { value: "120", label: "More than 3 months" },
] as const satisfies readonly Option[];

export const TOOLS = [
  { value: "cursor", label: "Cursor" },
  { value: "claude", label: "Claude" },
  { value: "chatgpt", label: "ChatGPT" },
  { value: "lovable", label: "Lovable" },
  { value: "bolt", label: "Bolt" },
  { value: "v0", label: "v0" },
  { value: "replit", label: "Replit" },
  { value: "nextjs", label: "Next.js" },
  { value: "supabase", label: "Supabase" },
  { value: "stripe", label: "Stripe" },
  { value: "bubble", label: "Bubble" },
  { value: "webflow", label: "Webflow" },
  { value: "no-code", label: "Other no-code" },
] as const satisfies readonly Option[];

/** How the first customer paid. Stored as the value in story_answers.answers.q29. */
export const PAYMENT_METHODS = [
  { value: "stripe", label: "Stripe" },
  { value: "gumroad", label: "Gumroad" },
  { value: "lemon-squeezy", label: "Lemon Squeezy" },
  { value: "paypal", label: "PayPal" },
  { value: "invoice", label: "Invoice or bank transfer" },
  { value: "other", label: "Other" },
] as const satisfies readonly Option[];

// Story questionnaire facts. Stored as the value in story_answers.answers.<id>, one list
// per question (see questions.ts). Each one is a future filter or SEO page.

/** What exactly got the first customer, on top of the channel. answers.q36 */
export const FIRST_CUSTOMER_TACTICS = [
  { value: "post-no-link", label: "A helpful post, no link" },
  { value: "post-with-link", label: "A post with a link to the product" },
  { value: "reply", label: "Replying to someone's post or comment" },
  { value: "cold-outreach", label: "A cold DM or email" },
  { value: "live-demo", label: "A live demo or call" },
  { value: "launch", label: "A launch (Product Hunt, Hacker News …)" },
  { value: "warm-network", label: "Asking friends or my network" },
  { value: "inbound", label: "They found me (search, app store, word of mouth)" },
  { value: "other", label: "Something else" },
] as const satisfies readonly Option[];

/** Videos made to win customers. "none" is an answer too. answers.q75 */
export const VIDEO_FORMATS = [
  { value: "demo", label: "Product demos" },
  { value: "talking", label: "Me talking to the camera" },
  { value: "tutorial", label: "Tutorials or how-tos" },
  { value: "build-in-public", label: "Building in public" },
  { value: "by-others", label: "Videos by customers or creators" },
  { value: "ads", label: "Video ads" },
  { value: "other", label: "Something else" },
  { value: NONE, label: "No videos so far" },
] as const satisfies readonly Option[];

/** answers.q76 */
export const VIDEO_RESULTS = [
  { value: "main", label: "Most of my customers" },
  { value: "some", label: "Some customers" },
  { value: "views-only", label: "Views, but no customers" },
  { value: "nothing", label: "Nothing" },
  { value: "too-early", label: "Too early to say" },
] as const satisfies readonly Option[];

/** Who the product is for. answers.q37 */
export const AUDIENCES = [
  { value: "creators", label: "Creators" },
  { value: "freelancers", label: "Freelancers" },
  { value: "agencies", label: "Agencies" },
  { value: "small-business", label: "Local or small businesses" },
  { value: "ecommerce", label: "E-commerce" },
  { value: "real-estate", label: "Real estate" },
  { value: "developers", label: "Developers" },
  { value: "marketers", label: "Marketers and sales teams" },
  { value: "coaches", label: "Coaches and consultants" },
  { value: "education", label: "Students and teachers" },
  { value: "health-fitness", label: "Health and fitness" },
  { value: "consumers", label: "Everyday consumers" },
  { value: "other", label: "Other" },
] as const satisfies readonly Option[];

/** answers.q38 */
export const CODING_BACKGROUNDS = [
  { value: "developer", label: "I was already a developer" },
  { value: "some-code", label: "I knew a little code" },
  { value: "no-code", label: "I had never coded before" },
] as const satisfies readonly Option[];

/** answers.q40 */
export const CUSTOMER_TYPES = [
  { value: "b2b", label: "Businesses (B2B)" },
  { value: "b2c", label: "Consumers (B2C)" },
  { value: "both", label: "Both" },
] as const satisfies readonly Option[];

/** answers.q41 */
export const PRICING_MODELS = [
  { value: "subscription", label: "Subscription" },
  { value: "one-time", label: "One-time payment" },
  { value: "usage", label: "Pay per use or credits" },
  { value: "mixed", label: "A mix" },
] as const satisfies readonly Option[];

/** How people start: lets us compare trials with paid-from-day-one. answers.q42 */
export const TRIAL_MODELS = [
  { value: "paid-day-one", label: "Paid from day one" },
  { value: "free-trial", label: "Free trial, then paid" },
  { value: "freemium", label: "Free plan, paid upgrade" },
] as const satisfies readonly Option[];

/** answers.q45 */
export const COMMITMENTS = [
  { value: "side-project", label: "Side project" },
  { value: "full-time", label: "Full-time" },
] as const satisfies readonly Option[];

/** How the article refers to the founder. answers.q67 */
export const PRONOUNS = [
  { value: "she", label: "She / her" },
  { value: "he", label: "He / him" },
  { value: "they", label: "They / them" },
] as const satisfies readonly Option[];

/** Where the founder works most days. answers.q69 */
export const WORKPLACES = [
  { value: "home", label: "At home" },
  { value: "cafe", label: "Cafés" },
  { value: "coworking", label: "A coworking space" },
  { value: "office", label: "My own office" },
  { value: "travelling", label: "On the road, a new place every few weeks" },
  { value: "other", label: "Somewhere else" },
] as const satisfies readonly Option[];

/** answers.q46 */
export const TEAM_SETUPS = [
  { value: "solo", label: "Just me" },
  { value: "co-founder", label: "With a co-founder" },
  { value: "team", label: "A small team" },
] as const satisfies readonly Option[];

export const values =<T extends readonly Option[]>(list: T) => list.map((o) => o.value) as [T[number]["value"], ...T[number]["value"][]];

export function labelOf(list: readonly Option[], value: string | number | null | undefined) {
  if (value == null) return null;
  return list.find((o) => o.value === String(value))?.label ?? String(value);
}

/** Pipe-separated slug lists for the transcript prompt, so prompt and DB use the same values. */
export const promptEnums = {
  product_type: values(PRODUCT_TYPES).join(" | "),
  first_customer_channel: values(CHANNELS).join(" | "),
  tools: values(TOOLS).join(", "),
};

/** Short form for cards: "~4 days", "~8 months". From 60 days on, months read better than a big day count. */
export function daysShort(days: number) {
  return days < 60 ? `~${days} days` : `~${Math.round(days / 30)} months`;
}

/** The form's range when the value is one of its midpoints, otherwise an exact value set by hand in the admin. */
export function timeToFirstLabel(days: number | null | undefined) {
  if (days == null) return null;
  return TIME_TO_FIRST_PAYMENT.find((o) => o.value === String(days))?.label ?? `About ${daysShort(days).slice(1)}`;
}

/**
 * The time to the first customer as a card shows it: a value in large type and a label in small type.
 * Cards without a revenue use cardLead() in posts.ts, which prefers another fact when the time is long.
 */
export function cardTime(days: number, label = "to first customer") {
  return { value: daysShort(days), label };
}
