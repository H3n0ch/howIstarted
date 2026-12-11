import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArticleBody } from "../../components/ArticleBody";
import { YouTubeEmbed } from "../../components/YouTubeEmbed";
import { faqFromBlocks, getPublishedPost, parseBody } from "../../lib/posts";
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
    <div className="mx-auto max-w-3xl px-5 py-12 sm:py-20">
      <Link href="/stories" className="text-sm font-semibold text-purple-600 hover:underline">← All stories</Link>
      <Suspense fallback={<p className="py-24 text-center text-purple-900/60">Loading story…</p>}>
        {params.then(({ slug }) => <Article slug={slug} />)}
      </Suspense>
      <ShareYourStory className="mt-16" />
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
  ].filter((f): f is { label: string; value: string } => Boolean(f.value));

  const stats = facts.filter((f) => f.label !== "Founder");

  const blocks = parseBody(post.body);
  const faq = faqFromBlocks(blocks);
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
    <article className="mt-6 text-neutral-950">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <h1 className="text-4xl font-extrabold leading-tight sm:text-5xl">{post.title}</h1>
      {post.excerpt && <p className="mt-5 text-xl text-neutral-600">{post.excerpt}</p>}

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

      <div className="mt-8 overflow-hidden rounded-3xl bg-purple-900 text-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 px-6 pt-6">
          <div className="flex items-center gap-3">
            {post.founder_photo ? (
              <Image
                src={post.founder_photo}
                alt={`Photo of ${post.founder}`}
                width={48}
                height={48}
                className="h-12 w-12 rounded-full object-cover ring-2 ring-lime-300"
              />
            ) : (
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-lime-300 text-lg font-extrabold text-purple-900" aria-hidden>
                {initials(post.founder)}
              </span>
            )}
            <div>
              <p className="font-bold leading-tight">{post.founder}</p>
              <p className="text-sm text-white/70">Founder of {post.product_name}</p>
            </div>
          </div>
          <a
            href={post.product_url}
            target="_blank"
            rel="noopener"
            className="rounded-full bg-lime-300 px-4 py-2 text-sm font-bold text-purple-900 hover:bg-lime-200"
          >
            Visit {post.product_name} →
          </a>
        </div>
        <dl className={`mt-6 grid gap-px bg-white/10 ${stats.length >= 3 ? "sm:grid-cols-3" : stats.length === 2 ? "sm:grid-cols-2" : ""}`}>
          {stats.map((f) => (
              <div key={f.label} className="bg-purple-900 px-6 py-5">
                <dt className="text-xs font-semibold uppercase tracking-wider text-lime-300">{f.label}</dt>
                <dd className="mt-1 text-2xl font-extrabold">{f.value}</dd>
              </div>
            ))}
        </dl>
      </div>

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
  );
}
