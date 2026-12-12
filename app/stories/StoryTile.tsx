import Image from "next/image";
import Link from "next/link";
import type { PublicPost } from "../lib/posts";
import { CHANNELS, labelOf } from "../lib/taxonomy";

export function FounderPhoto({ post, className = "" }: { post: PublicPost; className?: string }) {
  if (post.founder_photo) {
    return (
      <Image src={post.founder_photo} alt="" width={40} height={40} className={`size-10 shrink-0 rounded-full object-cover ${className}`} />
    );
  }
  const initials = post.founder.split(/\s+/).map((n) => n[0]).slice(0, 2).join("").toUpperCase();
  return (
    <span aria-hidden="true" className={`grid size-10 shrink-0 place-items-center rounded-full bg-lime-300 text-sm font-bold text-purple-900 ${className}`}>
      {initials}
    </span>
  );
}

/** The product shot, or the product's name when there is none. Fills its (relative) parent. */
export function ProductShot({ post, sizes, preload = false }: { post: PublicPost; sizes: string; preload?: boolean }) {
  return post.product_image ? (
    <Image
      src={post.product_image}
      alt=""
      fill
      sizes={sizes}
      preload={preload}
      className="object-cover object-top transition-transform duration-500 group-hover:scale-[1.03] motion-reduce:transform-none"
    />
  ) : (
    <span className="flex h-full items-center justify-center px-6 text-center text-3xl font-extrabold tracking-tight text-purple-600">
      {post.product_name}
    </span>
  );
}

/** One story in the grid: a large product shot with the monthly revenue set into its corner, headline below. */
export function StoryTile({ post }: { post: PublicPost }) {
  const channel = labelOf(CHANNELS, post.channel);
  return (
    <Link
      href={`/stories/${post.slug}`}
      className="group block rounded-3xl focus-visible:outline-2 focus-visible:outline-offset-8 focus-visible:outline-purple-600"
    >
      <div className="relative">
        <div className="relative aspect-[2.1] overflow-hidden rounded-3xl bg-lime-100">
          <ProductShot post={post} sizes="(min-width: 1100px) 510px, (min-width: 768px) 50vw, 100vw" />
          <span aria-hidden="true" className="absolute inset-0 rounded-3xl ring-1 ring-purple-900/10 ring-inset" />
          {post.youtube_id && (
            <span className="absolute top-4 right-4 rounded-full bg-purple-900 px-3 py-1 text-xs font-semibold text-white">▶ Video</span>
          )}
        </div>
        {post.revenue_monthly_usd != null && (
          <p className="absolute -bottom-px -left-px rounded-tr-2xl bg-paper pt-2.5 pr-4 leading-none lg:rounded-tr-3xl lg:pt-3 lg:pr-5">
            <span className="text-2xl font-extrabold tracking-tight tabular-nums lg:text-3xl text-purple-600">
              ${post.revenue_monthly_usd.toLocaleString("en-US")}
            </span>
            <span className="ml-1.5 text-sm font-medium text-purple-900/70">a month</span>
          </p>
        )}
      </div>
      <h3 className="mt-4 text-2xl font-extrabold leading-snug text-balance transition-colors group-hover:text-purple-600">
        {post.title}
      </h3>
      <p className="mt-2 line-clamp-2 text-purple-900/75">{post.excerpt}</p>
      <div className="mt-4 flex items-center gap-3 text-sm">
        <FounderPhoto post={post} />
        <p className="leading-snug">
          <span className="block font-semibold">{post.founder}</span>
          <span className="text-purple-900/70">
            {post.product_name}
            {channel && ` · first customer via ${channel}`}
          </span>
        </p>
      </div>
    </Link>
  );
}
