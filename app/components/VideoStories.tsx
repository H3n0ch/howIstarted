import Image from "next/image";
import Link from "next/link";
import type { PublicPost } from "../lib/posts";
import { CHANNELS, labelOf } from "../lib/taxonomy";
import { VideoThumb } from "./VideoThumb";

const PLAY = "M8 5.14v13.72a1 1 0 0 0 1.52.85l10.6-6.86a1 1 0 0 0 0-1.7L9.52 4.29A1 1 0 0 0 8 5.14Z";

/**
 * One interview: the video thumbnail leads, the click goes to the story's article, where the video plays.
 * Without a video yet: the product image and a "coming soon" tag, no play button that would promise one.
 */
function VideoCard({ post, large }: { post: PublicPost; large: boolean }) {
  const sizes = large ? "(min-width: 1024px) 1080px, 100vw" : "(min-width: 1024px) 540px, (min-width: 640px) 50vw, 100vw";
  const channel = labelOf(CHANNELS, post.channel);
  return (
    <Link
      href={`/stories/${post.slug}`}
      className="group block rounded-3xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-purple-600"
    >
      <div className="relative aspect-video overflow-hidden rounded-3xl bg-purple-900 shadow-[0_24px_48px_-20px_rgb(46_8_96/0.45)]">
        {post.youtube_id ? (
          <>
            <VideoThumb id={post.youtube_id} sizes={sizes} />
            <span className="absolute inset-0 grid place-items-center" aria-hidden="true">
              <span
                className={`grid place-items-center rounded-full bg-lime-500 text-purple-900 shadow-[0_8px_24px_rgb(46_8_96/0.4)] transition-transform duration-200 group-hover:scale-110 motion-reduce:transform-none ${
                  large ? "h-16 w-16 sm:h-20 sm:w-20" : "h-14 w-14"
                }`}
              >
                <svg viewBox="0 0 24 24" className={`ml-1 ${large ? "h-7 w-7 sm:h-8 sm:w-8" : "h-6 w-6"}`} fill="currentColor">
                  <path d={PLAY} />
                </svg>
              </span>
            </span>
          </>
        ) : (
          <>
            {post.product_image && (
              <Image
                src={post.product_image}
                alt=""
                fill
                sizes={sizes}
                className="object-cover object-top transition-transform duration-500 group-hover:scale-[1.03] motion-reduce:transform-none"
              />
            )}
            <span className="absolute inset-0 bg-purple-900/35" aria-hidden="true" />
            <span className="absolute inset-0 grid place-items-center">
              <span className={`rounded-full bg-lime-500 font-bold text-purple-900 shadow-[0_8px_24px_rgb(46_8_96/0.4)] ${large ? "px-6 py-3 text-base" : "px-4 py-2 text-sm"}`}>
                Video coming soon
              </span>
            </span>
          </>
        )}
        {post.revenue_monthly_usd != null && (
          <span className="absolute bottom-4 left-4 rounded-full bg-purple-900 px-3 py-1 text-sm font-bold text-white">
            ${post.revenue_monthly_usd.toLocaleString("en-US")}/mo
          </span>
        )}
      </div>
      <h3
        className={`mt-4 line-clamp-2 font-extrabold leading-snug transition-colors group-hover:text-purple-600 ${
          large ? "text-xl sm:text-2xl" : "text-lg"
        }`}
      >
        {post.title}
      </h3>
      <p className="mt-1 text-sm font-semibold text-purple-900/60">
        {post.founder} · {post.product_name}
        {channel && ` · via ${channel}`}
      </p>
    </Link>
  );
}

/** Three stories, video first: the newest with a video, then the newest still waiting for theirs. */
export function VideoStories({ posts }: { posts: PublicPost[] }) {
  const videos = [...posts.filter((p) => p.youtube_id), ...posts.filter((p) => !p.youtube_id)].slice(0, 3);
  if (videos.length === 0) return null;
  // One fills the row, two share it, three: the newest large with the others stacked beside it.
  const layout = { 1: "", 2: "sm:grid-cols-2", 3: "sm:grid-cols-2 lg:grid-cols-3" }[videos.length as 1 | 2 | 3];

  return (
    <section id="videos" className="mx-auto max-w-6xl scroll-mt-20 px-5 py-16">
      <p className="label text-purple-600">Watch</p>
      <h2 className="mt-2 text-2xl font-extrabold sm:text-3xl">Hear it from the founders</h2>
      <ul className={`mt-8 grid items-start gap-x-6 gap-y-8 ${layout}`}>
        {videos.map((post, i) => {
          const large = videos.length !== 2 && i === 0;
          return (
            <li key={post.slug} className={videos.length === 3 && large ? "sm:col-span-2 lg:row-span-2" : ""}>
              <VideoCard post={post} large={large} />
            </li>
          );
        })}
      </ul>
    </section>
  );
}
