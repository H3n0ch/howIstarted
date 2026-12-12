import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArticleBody, headingId } from "../../components/ArticleBody";
import { LogoLoader } from "../../components/LogoLoader";
import { NewsletterForm } from "../../components/NewsletterForm";
import { YouTubeEmbed } from "../../components/YouTubeEmbed";
import { faqFromBlocks, getPublishedPost, getPublishedPosts, parseBody, splitStory, type PublicPost } from "../../lib/posts";
import { site } from "../../lib/site";
import { CHANNELS, labelOf, TIME_TO_FIRST_PAYMENT } from "../../lib/taxonomy";
import robert from "@/public/robert.jpg";
import { ShareYourStory } from "../ShareYourStory";

export async function generateMetadata({ params }: PageProps<"/stories/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPublishedPost(slug);
  if (!post) return { title: "Story not found" };
  return {
    title: post.title,
    description: post.excerpt,
    alternates: { canonical: `${site.url}/stories/${post.slug}` },
    openGraph: {
      type: "article",
      title: post.title,
      description: post.excerpt,
      publishedTime: post.published_at ?? undefined,
      ...(post.product_image && { images: [{ url: post.product_image, alt: post.product_name }] }),
    },
    ...(post.product_image && { twitter: { card: "summary_large_image", images: [post.product_image] } }),
  };
}

export default function StoryArticlePage({ params }: PageProps<"/stories/[slug]">) {
  return (
    <div className="mx-auto max-w-[1040px] px-5 py-12 sm:py-16">
      <Link href="/stories" className="text-sm font-semibold text-purple-600 hover:underline">← All stories</Link>
      <Suspense
        fallback={
          <div className="flex min-h-[60vh] items-center justify-center">
            <LogoLoader label="Loading story" />
          </div>
        }
      >
        {params.then(({ slug }) => <Article slug={slug} />)}
      </Suspense>
      <ShareYourStory className="mt-16 lg:max-w-[680px]" />
    </div>
  );
}

type Fact = { label: string; value: string };

/** Founder, product link and the key numbers. A light card: in the sidebar on desktop, above the text on mobile. */
function FounderCard({ post, stats, className = "" }: { post: PublicPost; stats: Fact[]; className?: string }) {
  return (
    <div className={`rounded-2xl border border-line bg-white p-5 shadow-[0_8px_30px_rgba(46,8,96,0.05)] ${className}`}>
      <div className="flex items-center gap-3">
        {post.founder_photo ? (
          <Image
            src={post.founder_photo}
            alt={`Photo of ${post.founder}`}
            width={44}
            height={44}
            className="h-11 w-11 rounded-full object-cover"
          />
        ) : (
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-lime-300 font-extrabold text-purple-900" aria-hidden>
            {initials(post.founder)}
          </span>
        )}
        <div>
          <p className="font-bold leading-tight text-neutral-950">{post.founder}</p>
          <p className="text-sm text-neutral-500">Founder of {post.product_name}</p>
        </div>
      </div>
      <dl className="mt-4 divide-y divide-neutral-100 border-t border-neutral-100">
        {stats.map((f) => (
          <div key={f.label} className="flex items-baseline justify-between gap-4 py-2.5">
            <dt className="text-sm text-neutral-500">{f.label}</dt>
            <dd className="text-right font-bold text-purple-900">{f.value}</dd>
          </div>
        ))}
      </dl>
      <a href={post.product_url} target="_blank" rel="noopener" className="btn-primary mt-4 w-full py-2.5">
        Visit {post.product_name} →
      </a>
    </div>
  );
}

/** After the story, before the practical part: the one moment a reader has finished something and wants more. */
function NewsletterSlot() {
  return (
    <aside className="my-12 rounded-2xl border border-line bg-white p-6 sm:p-7" aria-label="Newsletter">
      <p className="text-lg font-bold text-neutral-950">One founder story a week.</p>
      <p className="mb-4 mt-1 text-neutral-600">How they got their first customers. Five minutes to read, one thing to try.</p>
      <NewsletterForm source="story" />
    </aside>
  );
}

function HostBox() {
  return (
    <aside className="mt-10 flex items-start gap-4 border-t border-neutral-200 pt-8" aria-label="About the host">
      <Image src={robert} alt="Robert, host of How I Started" sizes="56px" className="h-14 w-14 shrink-0 rounded-full object-cover object-top" />
      <div>
        <p className="font-bold text-neutral-950">Robert, host of {site.name}</p>
        <p className="mt-1 text-neutral-600">
          Robert believes a lot more people could live from something they built themselves.{" "}
          <Link href="/about" className="font-semibold text-purple-600 hover:underline">More about Robert</Link>
        </p>
      </div>
    </aside>
  );
}

/** Up to three other stories. Those with the same first-customer channel come first, then the newest. */
async function MoreStories({ post }: { post: PublicPost }) {
  const others = (await getPublishedPosts()).filter((p) => p.slug !== post.slug);
  const sameChannel = (p: PublicPost) => Number(post.channel !== null && p.channel === post.channel);
  const picks = others.sort((a, b) => sameChannel(b) - sameChannel(a)).slice(0, 3);
  if (picks.length === 0) return null;
  return (
    <nav className="mt-10" aria-label="More stories">
      <p className="label text-neutral-500">Read next</p>
      <ul className="mt-3 divide-y divide-neutral-200 border-y border-neutral-200">
        {picks.map((p) => (
          <li key={p.slug}>
            <Link href={`/stories/${p.slug}`} className="block py-4 font-bold leading-snug text-neutral-950 hover:text-purple-600">
              {p.title}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");
}

async function Article({ slug }: { slug: string }) {
  const post = await getPublishedPost(slug);
  if (!post) notFound();

  const facts = [
    { label: "Founder", value: post.founder },
    { label: "First customer via", value: labelOf(CHANNELS, post.channel) },
    { label: "Time to first payment", value: labelOf(TIME_TO_FIRST_PAYMENT, post.days_to_first_customer) },
    {
      label: "Revenue",
      value: post.revenue_monthly_usd != null ? `$${post.revenue_monthly_usd.toLocaleString("en-US")}/month` : null,
    },
  ].filter((f): f is Fact => Boolean(f.value));

  const stats = facts.filter((f) => f.label !== "Founder");

  const blocks = parseBody(post.body);
  const { story, practical } = splitStory(blocks);
  const faq = faqFromBlocks(blocks);
  const sections = blocks.flatMap((b) => (b.type === "h2" ? [b.text] : []));
  const url = `${site.url}/stories/${post.slug}`;
  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "Article",
      headline: post.title,
      description: post.excerpt,
      url,
      ...(post.published_at && { datePublished: post.published_at }),
      ...(post.product_image && { image: [post.product_image] }),
      about: { "@type": "Person", name: post.founder },
      publisher: { "@type": "Organization", name: site.name, url: site.url },
    },
    ...(faq.length
      ? [
          {
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: faq.map((f) => ({
              "@type": "Question",
              name: f.question,
              acceptedAnswer: { "@type": "Answer", text: f.answer },
            })),
          },
        ]
      : []),
  ];

  return (
    <div className="mt-6 lg:grid lg:grid-cols-[minmax(0,680px)_280px] lg:justify-between lg:gap-12">
    <article className="min-w-0 text-neutral-950">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <h1 className="text-3xl font-extrabold leading-[1.15] tracking-tight sm:text-[2.6rem]">{post.title}</h1>
      {post.excerpt && <p className="mt-5 text-xl leading-relaxed text-neutral-500">{post.excerpt}</p>}

      {/* The interview leads when there is one: the video cards on the home page link here. */}
      {post.youtube_id ? (
        <section className="mt-8" aria-label="Video interview">
          <YouTubeEmbed id={post.youtube_id} title={`Video interview with ${post.founder}`} />
        </section>
      ) : post.product_image && (
        <div className="mt-8 overflow-hidden rounded-3xl border border-line bg-white shadow-[0_8px_30px_rgba(46,8,96,0.06)]">
          <Image
            src={post.product_image}
            alt={post.product_name}
            // Usual screenshot size, only reserves the space: h-auto then follows the real image, so nothing is cropped.
            width={2400}
            height={1140}
            preload
            sizes="(min-width: 768px) 720px, 100vw"
            className="h-auto max-h-[80vh] w-full object-contain"
          />
        </div>
      )}

      <FounderCard post={post} stats={stats} className="mt-8 lg:hidden" />

      <div className="mt-10">
        <ArticleBody
          blocks={story}
          afterFirstParagraph={
            post.workspace_photo && (
              <Image
                src={post.workspace_photo}
                alt={`Where ${post.founder} works`}
                // Only reserves the space: h-auto then follows the real photo. Very tall ones are cropped.
                width={1440}
                height={960}
                sizes="(min-width: 768px) 680px, 100vw"
                className="my-2 h-auto max-h-[70vh] w-full rounded-3xl object-cover"
              />
            )
          }
        />
        <NewsletterSlot />
        {practical.length > 0 && <ArticleBody blocks={practical} />}
      </div>

      {post.published_at && (
        <p className="mt-10 text-sm text-neutral-500">
          Published {new Date(post.published_at).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}
        </p>
      )}
      <HostBox />
      <MoreStories post={post} />
    </article>

    {/* Desktop: the facts and the questions stay in view while reading. */}
    <aside className="hidden lg:block">
      <div className="sticky top-24 flex flex-col gap-6">
        <FounderCard post={post} stats={stats} />
        {sections.length > 1 && (
          <nav aria-label="In this story">
            <p className="label text-neutral-500">In this story</p>
            <ol className="mt-3 flex flex-col gap-1 border-l border-neutral-200">
              {sections.map((t) => (
                <li key={t}>
                  <a
                    href={`#${headingId(t)}`}
                    className="-ml-px block border-l-2 border-transparent py-1.5 pl-4 text-sm leading-snug text-neutral-600 hover:border-purple-600 hover:text-purple-900"
                  >
                    {t}
                  </a>
                </li>
              ))}
            </ol>
          </nav>
        )}
      </div>
    </aside>
    </div>
  );
}
