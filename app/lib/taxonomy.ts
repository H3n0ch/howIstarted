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
  { value: "other", label: "Other" },
] as const satisfies readonly Option[];

export const CHANNELS = [
  { value: "reddit", label: "Reddit" },
  { value: "x", label: "X (Twitter)" },
  { value: "linkedin", label: "LinkedIn" },
  { value: "cold-dm", label: "Cold DMs or emails" },
  { value: "product-hunt", label: "Product Hunt" },
  { value: "seo", label: "SEO / Google" },
  { value: "communities", label: "Communities (Discord, Slack, forums)" },
  { value: "friends-network", label: "Friends and network" },
  { value: "paid-ads", label: "Paid ads" },
  { value: "other", label: "Other" },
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

export const values = <T extends readonly Option[]>(list: T) => list.map((o) => o.value) as [T[number]["value"], ...T[number]["value"][]];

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
