import type { Metadata } from "next";
import { StoryCard } from "../components/StoryCard";
import { getPublishedPosts } from "../lib/posts";
import { ShareYourStory } from "./ShareYourStory";

export const metadata: Metadata = {
  title: "Stories",
  description: "How founders got their first paying customers, in their own words and with real numbers.",
};

export default async function StoriesPage() {
  const posts = await getPublishedPosts();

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
        <ul className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {posts.map((p) => (
            <li key={p.slug}>
              <StoryCard post={p} />
            </li>
          ))}
        </ul>
      )}

      <ShareYourStory className="mt-20" />
    </div>
  );
}
