import Image from "next/image";
import Link from "next/link";
import type { PublicPost } from "../lib/posts";
import { CHANNELS, labelOf } from "../lib/taxonomy";

/** One story as a card. `featured` lays it out wide: image left, text right (stacks on mobile).
 * Plain white instead of card-luxe: the green clashes with most product images. */
export function StoryCard({
  post,
  featured = false,
  heading: Heading = "h2",
}: {
  post: PublicPost;
  featured?: boolean;
  /** h3 when the card sits under a section heading, as on the home page. */
  heading?: "h2" | "h3";
}) {
  const channel = labelOf(CHANNELS, post.channel);
  return (
    <Link
      href={`/stories/${post.slug}`}
      className={`flex h-full overflow-hidden card-plain rounded-3xl transition duration-200 hover:-translate-y-1 hover:shadow-[0_2px_4px_rgb(46_8_96/0.06),0_32px_56px_-24px_rgb(46_8_96/0.28)] ${
        featured ? "flex-col md:flex-row" : "flex-col"
      }`}
    >
      {post.product_image && (
        <div
          className={`relative border-line bg-white ${
            featured ? "aspect-[16/9] border-b md:aspect-auto md:w-1/2 md:border-r md:border-b-0" : "aspect-[16/9] border-b"
          }`}
        >
          <Image
            src={post.product_image}
            alt=""
            fill
            sizes={featured ? "(min-width: 768px) 560px, 100vw" : "(min-width: 1024px) 360px, (min-width: 640px) 50vw, 100vw"}
            className="object-cover object-top"
          />
        </div>
      )}
      <div className={`flex flex-1 flex-col ${featured ? "p-8 sm:p-10" : "p-6"}`}>
        <div className="flex flex-wrap gap-2 text-xs font-semibold">
          {featured && <span className="rounded-full bg-purple-600 px-3 py-1 text-white">Latest story</span>}
          {channel && <span className="rounded-full bg-lime-300 px-3 py-1">via {channel}</span>}
          {post.revenue_monthly_usd != null && (
            <span className="rounded-full bg-purple-100 px-3 py-1 text-purple-700">
              ${post.revenue_monthly_usd.toLocaleString("en-US")}/mo
            </span>
          )}
          {post.days_to_first_customer != null && featured && (
            <span className="rounded-full bg-purple-100 px-3 py-1 text-purple-700">
              1st customer in ~{post.days_to_first_customer} days
            </span>
          )}
          {post.youtube_id && <span className="rounded-full bg-purple-900 px-3 py-1 text-white">▶ Video</span>}
        </div>
        <Heading className={`mt-4 font-extrabold leading-snug ${featured ? "text-2xl sm:text-3xl" : "text-xl"}`}>
          {post.title}
        </Heading>
        <p className={`mt-2 flex-1 text-purple-900/75 ${featured ? "text-lg" : ""}`}>{post.excerpt}</p>
        <p className="mt-5 text-sm font-semibold text-purple-600">
          {post.founder} · {post.product_name}
        </p>
      </div>
    </Link>
  );
}
