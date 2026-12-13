import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArticleBody, headingId } from "../../components/ArticleBody";
import { LogoLoader } from "../../components/LogoLoader";
import { NewsletterForm } from "../../components/NewsletterForm";
import { StoryContents } from "../../components/StoryContents";
import { YouTubeEmbed } from "../../components/YouTubeEmbed";
import { faqFromBlocks, getPublishedPost, getPublishedPosts, getSectionImages, isToldByFounder, parseBody, type PublicPost } from "../../lib/posts";
import { site } from "../../lib/site";
import { CHANNELS, labelOf, TIME_TO_FIRST_PAYMENT } from "../../lib/taxonomy";
import robert from "@/public/robert.jpg";
import { ShareYourStory } from "../ShareYourStory";
import { ProductShot } from "../StoryTile";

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
      <ShareYourStory className="mt-16 lg:ml-auto lg:max-w-[680px]" />
    </div>
  );
}

type Fact = { label: string; value: string };

/** Founder, revenue as the one big number (as on the story tiles), key facts and product link. Sits between the image and the text: a wide card, stacked on mobile. */
function FounderCard({ post, facts, className = "" }: { post: PublicPost; facts: Fact[]; className?: string }) {
  return (
    <div className={`card-luxe rounded-3xl p-6 sm:grid sm:grid-cols-[1fr_auto] sm:items-center sm:gap-x-6 sm:p-7 ${className}`}>
      <div className="flex items-center gap-3.5">
        {post.founder_photo ? (
          <Image
            src={post.founder_photo}
            alt={`Photo of ${post.founder}`}
            width={52}
            height={52}
            className="size-13 shrink-0 rounded-full object-cover"
          />
        ) : (
          <span className="flex size-13 shrink-0 items-center justify-center rounded-full bg-lime-300 text-lg font-bold text-purple-900" aria-hidden>
            {initials(post.founder)}
          </span>
        )}
        <div className="min-w-0">
          <p className="text-lg font-bold leading-tight tracking-tight text-neutral-950">{post.founder}</p>
          <p className="mt-0.5 text-sm leading-snug text-neutral-600">Founder of {post.product_name}</p>
        </div>
      </div>
      {(post.revenue_monthly_usd != null || facts.length > 0) && (
        <div className="mt-6 sm:col-span-2 sm:flex sm:items-end sm:gap-10 sm:border-t sm:border-purple-900/10 sm:pt-6">
          {post.revenue_monthly_usd != null && (
            <p className="shrink-0 leading-none max-sm:mb-5 sm:mr-auto">
              <span className="sr-only">Revenue: </span>
              <span className="text-4xl leading-none font-extrabold tracking-tight tabular-nums text-purple-600">
                ${post.revenue_monthly_usd.toLocaleString("en-US")}
              </span>{" "}
              <span className="text-sm font-medium text-neutral-600">a month</span>
            </p>
          )}
          {facts.length > 0 && (
            <dl className="flex flex-col gap-2.5 text-sm max-sm:border-t max-sm:border-purple-900/10 max-sm:pt-5 sm:flex-row sm:gap-10">
              {facts.map((f) => (
                <div key={f.label} className="flex items-baseline justify-between gap-4 sm:block">
                  <dt className="shrink-0 text-neutral-600">{f.label}</dt>
                  <dd className="text-right font-semibold text-neutral-950 sm:mt-1 sm:text-left sm:text-base sm:leading-snug">{f.value}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      )}
      <a
        href={post.product_url}
        target="_blank"
        rel="noopener"
        className="btn-primary mt-6 w-full sm:col-start-2 sm:row-start-1 sm:mt-0 sm:w-auto"
      >
        Visit {post.product_name} →
      </a>
    </div>
  );
}

/** After the last section: the reader has finished something and wants more, and nothing interrupts the story. */
function NewsletterSlot() {
  return (
    <aside className="my-12 rounded-2xl border border-line bg-white p-6 sm:p-7" aria-label="Newsletter">
      <p className="text-lg font-bold text-neutral-950">One founder story a week.</p>
      <p className="mb-4 mt-1 text-neutral-600">How they got their first customers. Five minutes to read, one thing to try.</p>
      <NewsletterForm source="story" />
    </aside>
  );
}

/**
 * The founder's profile from the free-text "X or LinkedIn" field. Only an "@handle" (X) or an
 * X or LinkedIn address becomes a link, anything else is left out.
 */
function socialLink(raw: string | null): { href: string; label: string } | null {
  const value = raw?.trim() ?? "";
  const handle = value.match(/^@([A-Za-z0-9_]{1,15})$/)?.[1];
  if (handle) return { href: `https://x.com/${handle}`, label: "on X" };
  let url: URL;
  try {
    url = new URL(/^https?:\/\//i.test(value) ? value : `https://${value}`);
  } catch {
    return null;
  }
  if (url.pathname === "/") return null;
  const host = url.hostname.replace(/^(www|m|mobile)\./, "");
  if (host === "x.com" || host === "twitter.com") return { href: `https://x.com${url.pathname}`, label: "on X" };
  if (host === "linkedin.com" || host.endsWith(".linkedin.com")) {
    return { href: `https://www.linkedin.com${url.pathname}`, label: "on LinkedIn" };
  }
  return null;
}

function LearnMore({ post }: { post: PublicPost }) {
  const social = socialLink(post.social);
  const link = "font-semibold text-purple-600 hover:underline";
  return (
    <section aria-label="Learn more">
      <p className="label text-neutral-500">Learn more</p>
      <ul className="mt-3 flex flex-col gap-2">
        <li>
          <a href={post.product_url} target="_blank" rel="noopener" className={link}>Visit {post.product_name} →</a>
        </li>
        {social && (
          <li>
            <a href={social.href} target="_blank" rel="noopener" className={link}>{post.founder} {social.label} →</a>
          </li>
        )}
      </ul>
    </section>
  );
}

function HostBox() {
  return (
    <aside className="mt-10 flex items-start gap-4 border-t border-neutral-200 pt-8" aria-label="About the host">
      <Image src={robert} alt={`Robert, host of ${site.name}`} sizes="56px" className="h-14 w-14 shrink-0 rounded-full object-cover object-top" />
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
      <p className="label text-neutral-500">More founder stories</p>
      <ul className="mt-4 grid gap-4 sm:grid-cols-3">
        {picks.map((p) => (
          <li key={p.slug}>
            <Link
              href={`/stories/${p.slug}`}
              className="group flex h-full flex-col rounded-3xl card-plain p-2.5 transition duration-200 hover:-translate-y-1 hover:shadow-[0_2px_4px_rgb(46_8_96/0.06),0_32px_56px_-24px_rgb(46_8_96/0.28)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-purple-600 motion-reduce:transform-none"
            >
              <div className="relative aspect-[2.1] overflow-hidden rounded-2xl bg-lime-100 after:absolute after:inset-0 after:rounded-2xl after:ring-1 after:ring-purple-900/10 after:ring-inset">
                <ProductShot post={p} sizes="(min-width: 640px) 220px, 100vw" />
              </div>
              <p className="px-2 pt-3.5 pb-2.5 text-lg font-bold leading-snug text-neutral-950 transition-colors group-hover:text-purple-600 sm:text-base sm:leading-snug">
                {p.title}
              </p>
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
  const [post, images] = await Promise.all([getPublishedPost(slug), getSectionImages(slug)]);
  if (!post) notFound();

  const facts = [
    { label: "First customer via", value: labelOf(CHANNELS, post.channel) },
    { label: "Time to first payment", value: labelOf(TIME_TO_FIRST_PAYMENT, post.days_to_first_customer) },
  ].filter((f): f is Fact => Boolean(f.value));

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
    <div data-story className="mt-6 lg:grid lg:grid-cols-[220px_minmax(0,680px)] lg:justify-between lg:gap-12">
    {/* Desktop: the sections stay in view on the left while reading. */}
    <aside className="hidden lg:block">
      <div className="sticky top-24">
        {sections.length > 1 && <StoryContents sections={sections.map((text) => ({ id: headingId(text), text }))} />}
      </div>
    </aside>
    <article className="min-w-0 text-neutral-950">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <h1 className="text-3xl font-extrabold leading-[1.15] tracking-tight sm:text-[2.6rem]">{post.title}</h1>
      {post.published_at && (
        <p className="mt-4 text-sm text-neutral-500">
          <time dateTime={post.published_at}>
            {new Date(post.published_at).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}
          </time>
        </p>
      )}

      {/* Every article opens the same way: title, date, card, then text. Images come inside the story. */}
      <FounderCard post={post} facts={facts} className="mt-8" />

      {/* High up, because the video cards on the home page link here. */}
      {post.youtube_id && (
        <section className="mt-8" aria-label="Video interview">
          <YouTubeEmbed id={post.youtube_id} title={`Video interview with ${post.founder}`} />
        </section>
      )}

      {post.excerpt && <p className="mt-10 text-xl leading-relaxed text-neutral-500">{post.excerpt}</p>}
      {isToldByFounder(blocks) && (
        <p className="mt-4 text-sm text-neutral-500">
          Told by {post.founder}, edited by {site.name}
        </p>
      )}

      <div className="mt-10">
        <ArticleBody
          blocks={blocks}
          images={images}
          workspaceImage={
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
          productImage={
            post.product_image && (
              <div className="my-2 overflow-hidden rounded-3xl border border-line bg-white shadow-[0_8px_30px_rgba(46,8,96,0.06)]">
                <Image
                  src={post.product_image}
                  alt={post.product_name}
                  // Usual screenshot size, only reserves the space: h-auto then follows the real image, so nothing is cropped.
                  width={2400}
                  height={1140}
                  sizes="(min-width: 768px) 680px, 100vw"
                  className="h-auto max-h-[80vh] w-full object-contain"
                />
              </div>
            )
          }
        />
        <NewsletterSlot />
        <LearnMore post={post} />
      </div>

      <MoreStories post={post} />
      <HostBox />
    </article>

    </div>
  );
}
