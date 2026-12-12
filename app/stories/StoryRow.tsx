import Image from "next/image";
import Link from "next/link";
import type { PublicPost } from "../lib/posts";
import { CHANNELS, labelOf } from "../lib/taxonomy";

/** One story as a full-width row: product shot, headline, then what it earns. Stacks on mobile. */
export function StoryRow({ post }: { post: PublicPost }) {
  const channel = labelOf(CHANNELS, post.channel);
  return (
    <Link
      href={`/stories/${post.slug}`}
      className="group grid gap-5 rounded-3xl py-8 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-purple-600 md:grid-cols-[17rem_minmax(0,1fr)] md:items-center md:gap-x-8 md:gap-y-3 lg:grid-cols-[21rem_minmax(0,1fr)_10rem] lg:gap-x-10"
    >
      <div className="relative aspect-[2.1] overflow-hidden rounded-2xl border border-line bg-lime-50">
        {post.product_image ? (
          <Image
            src={post.product_image}
            alt=""
            fill
            sizes="(min-width: 1024px) 320px, (min-width: 768px) 260px, 100vw"
            className="object-cover object-top transition-transform duration-300 group-hover:scale-[1.03] motion-reduce:transform-none"
          />
        ) : (
          <span className="flex h-full items-center justify-center px-6 text-center text-2xl font-extrabold tracking-tight text-purple-600">
            {post.product_name}
          </span>
        )}
      </div>

      <div>
        <h2 className="text-2xl font-extrabold leading-snug text-balance transition-colors group-hover:text-purple-600">
          {post.title}
        </h2>
        <p className="mt-2 line-clamp-3 text-purple-900/75">{post.excerpt}</p>
        <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm font-semibold text-purple-600">
          {post.founder_photo && (
            <Image src={post.founder_photo} alt="" width={28} height={28} className="size-7 rounded-full object-cover" />
          )}
          <span>
            {post.founder} · {post.product_name}
          </span>
          {channel && <span className="rounded-full bg-lime-300 px-3 py-1 text-xs text-purple-900">via {channel}</span>}
          {post.youtube_id && <span className="rounded-full bg-purple-900 px-3 py-1 text-xs text-white">▶ Video</span>}
        </div>
      </div>

      {post.revenue_monthly_usd != null && (
        <p className="flex items-baseline gap-2 md:col-start-2 lg:col-start-3 lg:block lg:text-right">
          <span className="text-3xl font-extrabold tracking-tight tabular-nums">
            ${post.revenue_monthly_usd.toLocaleString("en-US")}
          </span>
          <span className="text-sm text-purple-900/70 lg:mt-1 lg:block">a month</span>
        </p>
      )}
    </Link>
  );
}
