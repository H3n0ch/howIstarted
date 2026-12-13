import type { Metadata } from "next";
import { getPublishedPosts } from "../lib/posts";
import { site } from "../lib/site";
import { CHANNELS } from "../lib/taxonomy";
import { LatestStory } from "./LatestStory";
import { ShareYourStory } from "./ShareYourStory";
import { StoryBrowser, type Revenue } from "./StoryBrowser";
import { StoryStats } from "./StoryStats";
import { StoryTile } from "./StoryTile";

export const metadata: Metadata = {
  title: "Stories",
  description: "How founders got their first paying customers, in their own words and with real numbers.",
};

/** Null when the founder kept it private: then the story only shows up without a revenue filter. */
function revenueLevel(monthly: number | null): Revenue | null {
  if (monthly == null) return null;
  return monthly < 2000 ? "low" : monthly <= 10000 ? "mid" : "high";
}

export default async function StoriesPage() {
  const posts = await getPublishedPosts();
  const channels = CHANNELS.map((c) => ({
    value: c.value,
    label: c.label.replace(/ \(.*\)$/, ""),
    count: posts.filter((p) => p.channel === c.value).length,
  }))
    .filter((c) => c.count > 0)
    .sort((a, b) => b.count - a.count)
    .map(({ value, label }) => ({ value, label }));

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
              <LatestStory post={posts[0]} />
            </div>
            {posts.length > 1 && (
              <section className="mt-20">
                <StoryBrowser
                  channels={channels}
                  items={posts.map((p) => ({ slug: p.slug, channel: p.channel, revenue: revenueLevel(p.revenue_monthly_usd), tile: <StoryTile post={p} /> }))}
                />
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
