import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArticleBody, headingId } from "../../components/ArticleBody";
import { YouTubeEmbed } from "../../components/YouTubeEmbed";
import { faqFromBlocks, getPublishedPost, parseBody, type PublicPost } from "../../lib/posts";
import { site } from "../../lib/site";
import { CHANNELS, labelOf, TIME_TO_FIRST_PAYMENT } from "../../lib/taxonomy";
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
      <Suspense fallback={<p className="py-24 text-center text-purple-900/60">Loading story…</p>}>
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

      {post.product_image && (
        <div className="relative mt-8 aspect-[16/9] overflow-hidden rounded-3xl border border-line bg-white shadow-[0_8px_30px_rgba(46,8,96,0.06)]">
          <Image
            src={post.product_image}
            alt={post.product_name}
            fill
            preload
            sizes="(min-width: 768px) 720px, 100vw"
            className="object-cover object-top"
          />
        </div>
      )}

      <FounderCard post={post} stats={stats} className="mt-8 lg:hidden" />

      {post.youtube_id && (
        <section className="mt-10" aria-label="Video interview">
          <h2 className="label text-purple-600">Watch the interview</h2>
          <div className="mt-3">
            <YouTubeEmbed id={post.youtube_id} title={`Video interview with ${post.founder}`} />
          </div>
        </section>
      )}

      <div className="mt-10">
        <ArticleBody blocks={blocks} />
      </div>

      {post.published_at && (
        <p className="mt-10 text-sm text-neutral-500">
          Published {new Date(post.published_at).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}
        </p>
      )}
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
