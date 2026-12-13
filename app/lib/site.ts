/** The sizes of business we want stories from, worded the same everywhere. */
const revenueLevels = "$2K, $10K or $100K a month";

export const site = {
  name: "How I Started",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "https://howistarted.io",
  tagline: "A laptop, new tech, real income.",
  revenueLevels,
  description: `Real people making money from their laptop with AI, whether it's ${revenueLevels}. What they built and how they got their first customers.`,
  host: "Robert",
  // Leave a link empty to hide it in the footer.
  social: {
    x: "https://x.com/bretkerrones",
    linkedin: "",
    youtube: "",
  },
};

export const channels = [
  "Reddit",
  "SEO",
  "Cold DMs",
  "X",
  "Product Hunt",
  "Communities",
  "Instagram",
  "TikTok",
  "Telegram",
  "Facebook",
  "YouTube",
  "LinkedIn",
];
