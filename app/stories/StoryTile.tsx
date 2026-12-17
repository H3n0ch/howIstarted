import Image from "next/image";
import Link from "next/link";
import { ChannelMark } from "../components/ChannelLogo";
import { cardRevenue, type PublicPost } from "../lib/posts";
import { cardTime } from "../lib/taxonomy";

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

/** One story in the grid, on the same white card as LatestStory: a large product shot with the monthly revenue set into its corner, the first-customer channel beside it in the same size, headline below. */
export function StoryTile({ post }: { post: PublicPost }) {
  // "via Other" says nothing, so that one is left out.
  const channel = post.channel && post.channel !== "other" ? post.channel : null;
  // A small revenue is not the headline: then the time to the first customer takes its place.
  const revenue = cardRevenue(post);
  const days = revenue == null ? post.days_to_first_customer : null;
  return (
    <Link
      href={`/stories/${post.slug}`}
      className="group flex h-full flex-col rounded-[2rem] card-plain p-3 transition duration-200 hover:-translate-y-1 hover:shadow-[0_2px_4px_rgb(46_8_96/0.06),0_32px_56px_-24px_rgb(46_8_96/0.28)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-purple-600 motion-reduce:transform-none sm:p-4"
    >
      <div className="relative">
        <div className="relative aspect-[2.1] overflow-hidden rounded-[1.35rem] bg-lime-100">
          <ProductShot post={post} sizes="(min-width: 1100px) 510px, (min-width: 768px) 50vw, 100vw" />
          <span aria-hidden="true" className="absolute inset-0 rounded-[1.35rem] ring-1 ring-purple-900/10 ring-inset" />
          {post.youtube_id && (
            <span className="absolute top-4 right-4 rounded-full bg-purple-900 px-3 py-1 text-xs font-semibold text-white">▶ Video</span>
          )}
        </div>
        {(revenue != null || days != null || channel) && (
          <p className="absolute -bottom-px -left-px flex max-w-full flex-wrap items-baseline gap-x-2 gap-y-1 rounded-tr-2xl bg-paper pt-2.5 pr-4 text-2xl leading-none font-extrabold tracking-tight text-purple-600 lg:rounded-tr-3xl lg:pt-3 lg:pr-5 lg:text-3xl lg:leading-none">
            {revenue != null && (
              <span className="tabular-nums">
                ${revenue.toLocaleString("en-US")}
                <span className="ml-1.5 text-sm font-medium tracking-normal text-purple-900/70">a month</span>
              </span>
            )}
            {days != null && (
              <span className="tabular-nums">
                {cardTime(days).value}
                <span className="ml-1.5 text-sm font-medium tracking-normal text-purple-900/70">{cardTime(days).label}</span>
              </span>
            )}
            {channel && (
              <span className="inline-flex items-baseline gap-2">
                <span className="text-sm font-medium tracking-normal text-purple-900/70">
                  <span className="sr-only">first customer </span>via
                </span>
                <span><ChannelMark channel={channel} /></span>
              </span>
            )}
          </p>
        )}
      </div>
      <div className="flex flex-1 flex-col px-3 pt-5 pb-3">
        <h3 className="text-2xl font-extrabold leading-snug text-balance transition-colors group-hover:text-purple-600">
          {post.title}
        </h3>
        <p className="mt-2 line-clamp-2 text-purple-900/75">{post.excerpt}</p>
        <div className="mt-auto flex items-center gap-3 pt-5 text-sm">
          <FounderPhoto post={post} />
          <p className="leading-snug">
            <span className="block font-semibold">{post.founder}</span>
            <span className="text-purple-900/70">{post.product_name}</span>
          </p>
        </div>
      </div>
    </Link>
  );
}
