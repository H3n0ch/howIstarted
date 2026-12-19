import type { Metadata } from "next";
import { channelName } from "../lib/channel-ranking";
import { byLiving, getPublishedPosts, type PublicPost } from "../lib/posts";
import { site } from "../lib/site";
import { CHANNELS, labelOf, PRODUCT_TYPES, TOOLS, type Option } from "../lib/taxonomy";
import { LatestStory } from "./LatestStory";
import { ShareYourStory } from "./ShareYourStory";
import { StoryBrowser, type BrowserItem, type Filter } from "./StoryBrowser";
import { StoryStats } from "./StoryStats";
import { StoryTile } from "./StoryTile";

export const metadata: Metadata = {
  title: "Stories",
  alternates: { canonical: "/stories" },
  description: "How founders got their first paying customers, in their own words and with real numbers.",
};

/** Null when the founder kept it private: then the story only shows up without a revenue filter. */
function revenueLevel(monthly: number | null) {
  if (monthly == null) return null;
  return monthly < 2000 ? "low" : monthly <= 10000 ? "mid" : "high";
}

const REVENUES: Option[] = [
  { value: "low", label: "Under $2K" },
  { value: "mid", label: "$2K–$10K" },
  { value: "high", label: "Over $10K" },
];

/** Only public fields, and not the article itself: the browser gets this text for every story. */
function toItem(post: PublicPost): BrowserItem {
  const revenue = revenueLevel(post.revenue_monthly_usd);
  const named = (value: string | null) => (value && value !== "other" ? [value] : []);
  const channel = named(post.channel);
  const type = named(post.product_type);
  return {
    slug: post.slug,
    values: { channel, revenue: revenue ? [revenue] : [], type, tool: post.tools },
    search: [
      post.title,
      post.excerpt,
      post.product_name,
      post.founder,
      ...type.map((t) => labelOf(PRODUCT_TYPES, t)),
      ...post.tools.map((t) => labelOf(TOOLS, t)),
      ...channel.map((c) => labelOf(CHANNELS, c)),
    ]
      .join(" ")
      .toLowerCase(),
    tile: <StoryTile post={post} />,
  };
}

/** The filter rows, each with only the values that stories have, the most common first. */
function filtersFor(items: BrowserItem[]): Filter[] {
  const used = (key: Filter["key"], list: readonly Option[]) => {
    const count = (o: Option) => items.filter((i) => i.values[key].includes(o.value)).length;
    return list.filter((o) => count(o) > 0).sort((a, b) => count(b) - count(a));
  };
  const filters: Filter[] = [
    { key: "type", label: "Product", options: used("type", PRODUCT_TYPES) },
    { key: "tool", label: "Built with", options: used("tool", TOOLS) },
    { key: "channel", label: "First customer", options: used("channel", CHANNELS.map((c) => ({ value: c.value, label: channelName(c.value) }))) },
    // Stays in order of size, and shows the empty levels too.
    { key: "revenue", label: "Revenue a month", options: items.some((i) => i.values.revenue.length > 0) ? REVENUES : [] },
  ];
  return filters.filter((f) => f.options.length > 1);
}

export default async function StoriesPage() {
  const posts = await getPublishedPosts();
  // The big card goes to the newest story that makes a living, the newest of all when none does.
  const latest = byLiving(posts)[0];
  const items = posts.map(toItem);

  return (
    <>
      <section>
        <div className="mx-auto max-w-6xl px-5 pt-14 sm:pt-20">
          <h1 className="max-w-4xl text-4xl font-extrabold leading-[1.22] tracking-tight text-balance sm:text-6xl">
            How founders got their{" "}
            <span className="rounded-[0.2em] bg-lime-500 box-decoration-clone px-[0.18em]">first paying customers.</span>
          </h1>
          <p className="mt-5 max-w-3xl text-lg text-purple-900/80 sm:text-xl">
            The post, the DM, the first payment. In their own words, whether they make {site.revenueLevels}.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-5 pb-16 sm:pb-24">
        {posts.length === 0 ? (
          <p className="mt-14 card-luxe rounded-3xl p-8 text-purple-900/70">
            The first stories are being written right now. Check back soon, or share yours below.
          </p>
        ) : (
          <>
            <div className="mt-10 sm:mt-12">
              <LatestStory post={latest} />
            </div>
            {posts.length > 1 && (
              <section className="mt-20">
                <StoryBrowser items={items} featured={latest.slug} filters={filtersFor(items)} />
              </section>
            )}
          </>
        )}

        <StoryStats posts={posts} className="mt-20" />

        <ShareYourStory className="mt-24" />
      </div>
    </>
  );
}
