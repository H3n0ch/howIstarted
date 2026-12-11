import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { getPublishedPosts, type PublicPost } from "../lib/posts";
import { CHANNELS, labelOf } from "../lib/taxonomy";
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
        <p className="mt-14 rounded-3xl bg-white p-8 text-purple-900/70 shadow-sm">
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

function StoryCard({ post }: { post: PublicPost }) {
  const channel = labelOf(CHANNELS, post.channel);
  return (
    <Link
      href={`/stories/${post.slug}`}
      className="flex h-full flex-col overflow-hidden rounded-3xl bg-white shadow-sm transition-shadow hover:shadow-md"
    >
      {post.product_image && (
        <div className="relative aspect-[16/9] bg-purple-100">
          <Image
            src={post.product_image}
            alt=""
            fill
            sizes="(min-width: 1024px) 360px, (min-width: 640px) 50vw, 100vw"
            className="object-cover object-top"
          />
        </div>
      )}
      <div className="flex flex-1 flex-col p-6">
        <div className="flex flex-wrap gap-2 text-xs font-semibold">
          {channel && <span className="rounded-full bg-lime-300 px-3 py-1">via {channel}</span>}
          {post.revenue_monthly_usd != null && (
            <span className="rounded-full bg-purple-100 px-3 py-1 text-purple-700">
              ${post.revenue_monthly_usd.toLocaleString("en-US")}/mo
            </span>
          )}
          {post.youtube_id && (
            <span className="rounded-full bg-purple-900 px-3 py-1 text-white">▶ Video</span>
          )}
        </div>
        <h2 className="mt-4 text-xl font-extrabold leading-snug">{post.title}</h2>
        <p className="mt-2 flex-1 text-purple-900/75">{post.excerpt}</p>
        <p className="mt-5 text-sm font-semibold text-purple-600">
          {post.founder} · {post.product_name}
        </p>
      </div>
    </Link>
  );
}
