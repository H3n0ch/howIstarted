/** The sizes of business we want stories from, worded the same everywhere. */
const revenueLevels = "$2K, $10K or $100K a month";

export const site = {
  name: "Pinned",
  // Netlify sets URL to the site's primary domain, so links follow the domain set there.
  url: process.env.NEXT_PUBLIC_SITE_URL || process.env.URL || "https://pinnedstory.com",
  /** For texts that leave this computer: `url` is localhost when the admin runs locally. */
  publicUrl: "https://pinnedstory.com",
  tagline: "A laptop, new tech, real income.",
  revenueLevels,
  description: `Real people making money from their laptop with AI, whether it's ${revenueLevels}. What they built and how they got their first customers.`,
  host: "Robert",
  /** Behind every "Contact us" link. */
  email: "hello@pinnedstory.com",
  // Leave a link empty to hide it in the footer.
  social: {
    x: "https://x.com/bretkerrones",
    linkedin: "",
    youtube: "",
  },
};
