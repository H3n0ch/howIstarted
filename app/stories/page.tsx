import type { Metadata } from "next";
import { StoryCard } from "../components/StoryCard";
import { getPublishedPosts } from "../lib/posts";
import { ShareYourStory } from "./ShareYourStory";
import { StoryRow } from "./StoryRow";

export const metadata: Metadata = {
  title: "Stories",
  description: "How founders got their first paying customers, in their own words and with real numbers.",
};

export default async function StoriesPage() {
  const posts = await getPublishedPosts();
  const [latest, ...older] = posts;

  return (
    <div className="mx-auto max-w-6xl px-5 py-16 sm:py-24">
      <p className="label text-purple-600">Stories</p>
      <h1 className="mt-3 max-w-3xl text-4xl font-extrabold leading-tight sm:text-5xl">
        How founders got their first paying customers.
      </h1>
      <p className="mt-5 max-w-2xl text-lg text-purple-900/80">
        The post, the DM, the first payment. In their own words, with real numbers.
      </p>

      {posts.length === 0 ? (
        <p className="mt-14 card-luxe rounded-3xl p-8 text-purple-900/70">
          The first stories are being written right now. Check back soon, or share yours below.
        </p>
      ) : (
        <>
          <div className="mt-14">
            <StoryCard post={latest} featured />
          </div>
          {older.length > 0 && (
            <ul className="mt-8 divide-y divide-line">
              {older.map((p) => (
                <li key={p.slug}>
                  <StoryRow post={p} />
                </li>
              ))}
            </ul>
          )}
        </>
      )}

      <ShareYourStory className="mt-20" />
    </div>
  );
}
