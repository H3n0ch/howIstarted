import Link from "next/link";
import { ChannelMark } from "../components/ChannelLogo";
import { cardLead, cardRevenue, type PublicPost } from "../lib/posts";
import { cardTime } from "../lib/taxonomy";
import { FounderPhoto, ProductShot } from "./StoryTile";

/** The newest story, large on a white card: product shot, headline, and its numbers in a row. */
export function LatestStory({ post }: { post: PublicPost }) {
  const channel = post.channel !== "other" ? post.channel : null;
  // Below a living revenue the number stays in the article, not on the card.
  const revenue = cardRevenue(post);
  const facts = [
    revenue != null && { value: `$${revenue.toLocaleString("en-US")}`, label: "a month" },
    revenue != null && post.days_to_first_customer != null ? cardTime(post.days_to_first_customer) : cardLead(post),
    channel && { value: <ChannelMark channel={channel} />, label: "first channel" },
  ].filter((f) => f != null && f !== false && f !== "");

  return (
    <Link
      href={`/stories/${post.slug}`}
      className="group block overflow-hidden rounded-[2rem] card-plain p-3 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-purple-600 sm:p-4"
    >
      <div className="grid lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] lg:items-center">
        <div className="relative aspect-[2.1] overflow-hidden rounded-[1.35rem] bg-lime-100 after:absolute after:inset-0 after:rounded-[1.35rem] after:ring-1 after:ring-purple-900/10 after:ring-inset">
          <ProductShot post={post} sizes="(min-width: 1100px) 630px, 100vw" preload />
        </div>
        <div className="px-3 pt-7 pb-5 sm:px-6 lg:py-4 lg:pr-6 lg:pl-9">
          <p className="label text-purple-600">Latest story{post.youtube_id && " · with video"}</p>
          <h2 className="mt-3 text-2xl font-extrabold leading-tight text-balance sm:text-3xl">{post.title}</h2>
          <p className="mt-3 line-clamp-4 text-purple-900/75">{post.excerpt}</p>
        </div>
      </div>
      <div className="mx-3 flex flex-col gap-6 border-t border-line pt-5 pb-3 sm:mx-4 md:flex-row md:items-center md:justify-between lg:mt-5">
        {facts.length > 0 && (
          <dl className="flex flex-wrap gap-x-5 gap-y-4 sm:gap-x-12">
            {facts.map((f) => (
              <div key={f.label} className="flex flex-col-reverse justify-end">
                <dt className="text-sm text-purple-900/70">{f.label}</dt>
                <dd className="text-xl font-extrabold tracking-tight text-purple-600 sm:text-3xl">{f.value}</dd>
              </div>
            ))}
          </dl>
        )}
        <div className="flex flex-1 items-center gap-3 text-sm md:justify-end">
          <FounderPhoto post={post} />
          <p className="leading-snug">
            <span className="block font-semibold">{post.founder}</span>
            <span className="text-purple-900/70">{post.product_name}</span>
          </p>
          <span
            aria-hidden="true"
            className="ml-auto grid size-12 shrink-0 place-items-center rounded-full bg-lime-500 text-xl text-purple-900 transition-transform duration-200 group-hover:translate-x-1 motion-reduce:transform-none md:ml-5"
          >
            →
          </span>
        </div>
      </div>
    </Link>
  );
}
