import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArticleBody, headingId } from "../../components/ArticleBody";
import { CardTabs } from "../../components/CardTabs";
import { LogoLoader } from "../../components/LogoLoader";
import { NewsletterForm } from "../../components/NewsletterForm";
import { StoryContents } from "../../components/StoryContents";
import { YouTubeEmbed } from "../../components/YouTubeEmbed";
import { channelName } from "../../lib/channel-ranking";
import { getLiveLinks, type LiveLinks } from "../../lib/hubs";
import { cardRevenue, faqFromBlocks, getCardFacts, getPublishedPost, getPublishedPosts, getSectionImages, isToldByFounder, parseBody, readingMinutes, type CardFacts, type Fact, type PublicPost } from "../../lib/posts";
import { site } from "../../lib/site";
import { cardTime, labelOf, PRODUCT_TYPES, timeToFirstLabel, TOOLS } from "../../lib/taxonomy";
import { ShareYourStory } from "../ShareYourStory";
import { FounderPhoto, ProductShot } from "../StoryTile";
import { ReadingTracker } from "./ReadingTracker";
import { ShareButtons } from "./ShareButtons";
import { StartAtTop } from "./StartAtTop";

export async function generateMetadata({ params }: PageProps<"/stories/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPublishedPost(slug);
  if (!post) return { title: "Story not found" };
  return {
    title: post.title,
    description: post.excerpt,
    alternates: { canonical: `${site.url}/stories/${post.slug}` },
    // The image comes from opengraph-image.tsx next to this file; images set here would replace it.
    openGraph: {
      type: "article",
      siteName: site.name,
      title: post.title,
      description: post.excerpt,
      publishedTime: post.published_at ?? undefined,
    },
    // X prints this title over the image, which already shows the real one. Replaces the object in layout.tsx.
    twitter: {
      card: "summary_large_image",
      creator: "@bretkerrones",
      title: "Read the story",
      description: post.excerpt,
    },
  };
}

export default function StoryArticlePage({ params }: PageProps<"/stories/[slug]">) {
  return (
    // The measures on this page are in px on purpose: taken from a starterstory.com article, while our rem is 15px.
    <div className="mx-auto max-w-[1032px] px-5 pt-6 pb-16 lg:pt-[24px]">
      <Link href="/stories" className="text-sm font-semibold text-purple-600 hover:underline lg:hidden">← All stories</Link>
      <Suspense
        fallback={
          <div className="flex min-h-[60vh] items-center justify-center">
            <LogoLoader label="Loading story" />
          </div>
        }
      >
        {params.then(({ slug }) => <Article slug={slug} />)}
      </Suspense>
      <ShareYourStory className="mt-16 lg:ml-auto lg:max-w-[760px]" />
    </div>
  );
}

const factLink = "underline decoration-white/40 underline-offset-4 hover:decoration-white";

function FactRow({ facts }: { facts: Fact[] }) {
  return (
    <dl className={facts.length > 4 ? "grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-4" : "flex flex-wrap gap-x-8 gap-y-3"}>
      {facts.map((f) => (
        <div key={f.label}>
          <dt className="text-xs text-white/75">{f.label}</dt>
          <dd className="text-sm leading-snug font-semibold">
            {f.href ? <Link href={f.href} className={factLink}>{f.value}</Link> : f.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

/**
 * The founder's own space, built like the one on starterstory.com: a slim purple box right under the title,
 * tabs along its top, then one row with the founder and three key numbers. A tab without content is left out.
 */
function FounderCard({ post, card, idea, live, className = "" }: { post: PublicPost; card: CardFacts; idea: string | null; live: LiveLinks; className?: string }) {
  const social = socialLink(post.social);
  const domain = new URL(post.product_url).hostname.replace(/^www\./, "");
  const channel = post.channel && post.channel !== "other" ? channelName(post.channel) : null;
  const time = timeToFirstLabel(post.days_to_first_customer);
  const link = "font-semibold text-white underline decoration-white/40 underline-offset-4 hover:decoration-white";
  const channelHub = post.channel ? live.channel.get(post.channel)?.path : undefined;
  const typeHub = post.product_type ? live.type.get(post.product_type)?.path : undefined;
  const toolHubs = new Map([...live.tool.values()].map((h) => [h.name, h.path]));
  const business = card.business.map((f) => (f.label === "Product" && typeHub ? { ...f, href: typeHub } : f));
  const numbers = [
    { label: "Revenue/mo", value: post.revenue_monthly_usd != null ? `$${post.revenue_monthly_usd.toLocaleString("en-US")}` : null },
    { label: "Founders", value: card.founders },
    { label: "First customer", value: channel, href: channelHub },
  ].filter((n) => n.value != null);

  const tabs = [
    {
      label: "About",
      show: true,
      content: (
        <div className="flex flex-col gap-[16px] sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-center gap-[12px] sm:pl-[4px]">
            {post.founder_photo ? (
              <Image
                src={post.founder_photo}
                alt={`Photo of ${post.founder}`}
                width={100}
                height={100}
                className="size-[72px] sm:size-[100px] shrink-0 rounded-full object-cover"
              />
            ) : (
              <span className="flex size-[72px] sm:size-[100px] shrink-0 items-center justify-center rounded-full bg-lime-300 text-[28px] font-bold text-purple-900" aria-hidden>
                {initials(post.founder)}
              </span>
            )}
            <div className="min-w-0">
              <p className="text-[20px] leading-[30px]">{post.founder}</p>
              <p className="text-[16px] leading-[26px]">Founder, <span className="font-semibold">{post.product_name}</span></p>
            </div>
          </div>
          {numbers.length > 0 && (
            <dl className="flex shrink-0 gap-7 sm:gap-0 sm:pr-[16px]">
              {numbers.map((n) => (
                <div key={n.label} className="flex flex-col-reverse justify-end sm:min-w-[106px] sm:px-[6px] sm:text-center">
                  <dt className="text-[12px] leading-[18px] uppercase">{n.label}</dt>
                  <dd className="text-[20px] leading-[30px] tabular-nums text-lime-300">
                    {n.href ? <Link href={n.href} className="underline decoration-lime-300/40 underline-offset-4 hover:decoration-lime-300">{n.value}</Link> : n.value}
                  </dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      ),
    },
    {
      label: "Business",
      show: true,
      content: (
        <>
          <p className="mb-3 flex flex-wrap items-baseline gap-x-4 gap-y-1 text-sm">
            <span className="text-[1.333rem] leading-tight">{post.product_name}</span>
            <a href={post.product_url} target="_blank" rel="noopener" className={link}>{domain}</a>
            {social && (
              <a href={social.href} target="_blank" rel="noopener" className={link}>
                Contact {post.founder.split(/\s+/)[0]} {social.label}
              </a>
            )}
          </p>
          <FactRow facts={business} />
        </>
      ),
    },
    {
      label: "Idea",
      show: Boolean(idea) || card.idea.length > 0,
      content: (
        <>
          {idea && <p className="mb-3 line-clamp-3 text-base leading-relaxed">{idea}</p>}
          <FactRow facts={time ? [...card.idea, { label: "Time to first payment", value: time }] : card.idea} />
        </>
      ),
    },
    {
      label: "Tools",
      show: card.tools.length > 0 || card.costs.length > 0,
      content: (
        <>
          {card.tools.length > 0 && (
            <ul aria-label="Built with" className="flex flex-wrap gap-2">
              {card.tools.map((t) => {
                const href = toolHubs.get(t);
                return (
                  <li key={t} className="rounded-full bg-white/15 text-sm font-semibold">
                    {href ? (
                      <Link href={href} className="block rounded-full px-3 py-1 underline decoration-white/40 underline-offset-4 hover:bg-white/25 hover:decoration-white">{t}</Link>
                    ) : (
                      <span className="block px-3 py-1">{t}</span>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
          {card.costs.length > 0 && <div className="mt-3"><FactRow facts={card.costs} /></div>}
        </>
      ),
    },
  ].filter((t) => t.show);

  return (
    <section aria-label={`${post.founder}, ${post.product_name}`} className={`rounded-[16px] bg-purple-600 p-[16px] text-white shadow-[0_16px_32px_-12px_rgb(46_8_96/0.35)] ${className}`}>
      <CardTabs
        tabs={tabs.map(({ label, content }) => ({ label, content }))}
        action={
          <a href={post.product_url} target="_blank" rel="noopener" className="shrink-0 text-[12px] leading-[18px] font-semibold uppercase hover:underline">
            Visit<span className="max-sm:sr-only"> {post.product_name}</span> ↗
          </a>
        }
      />
    </section>
  );
}

/** After the last section: the reader has finished something and wants more, and nothing interrupts the story. Same green box as /newsletter. */
function NewsletterSlot() {
  return (
    <aside className="my-12 rounded-3xl bg-lime-300 p-6 sm:p-8" aria-label="Newsletter">
      <p className="text-lg font-bold text-purple-900">Real founder stories in your inbox.</p>
      <p className="mb-4 mt-1 text-purple-900/80">How they got their first customers. Five minutes to read, one thing to try.</p>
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

/** Up to three other stories. Those with the same first-customer channel come first, then the newest. */
async function MoreStories({ post, live }: { post: PublicPost; live: LiveLinks }) {
  const others = (await getPublishedPosts()).filter((p) => p.slug !== post.slug);
  const sameChannel = (p: PublicPost) => Number(post.channel !== null && p.channel === post.channel);
  const picks = others.sort((a, b) => sameChannel(b) - sameChannel(a)).slice(0, 3);
  if (picks.length === 0) return null;
  const hub = post.channel ? live.channel.get(post.channel) : undefined;
  const typeHub = post.product_type ? live.type.get(post.product_type) : undefined;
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
              <MoreStoryInfo post={p} />
            </Link>
          </li>
        ))}
      </ul>
      {hub && (
        <p className="mt-5">
          <Link href={hub.path} className="font-semibold text-purple-600 hover:underline">
            All founders who got their first customer from {hub.name} →
          </Link>
        </p>
      )}
      {typeHub && (
        <p className="mt-2">
          <Link href={typeHub.path} className="font-semibold text-purple-600 hover:underline">
            More {typeHub.name} ideas from real founders →
          </Link>
        </p>
      )}
    </nav>
  );
}

/**
 * The text part of a card under the article: kind of product, headline, a two-line teaser, then the numbers as
 * small chips (revenue in green, how the first customer came, the tools) and the founder with the reading time.
 */
function MoreStoryInfo({ post }: { post: PublicPost }) {
  const type = labelOf(PRODUCT_TYPES, post.product_type);
  const revenue = cardRevenue(post);
  const days = revenue == null ? post.days_to_first_customer : null;
  const channel = post.channel && post.channel !== "other" ? channelName(post.channel) : null;
  const tools = post.tools.slice(0, 2).map((t) => labelOf(TOOLS, t) ?? t);
  const chip = "rounded-md bg-purple-900/[0.06] px-2 py-0.5 text-xs font-medium text-purple-900/80";
  return (
    <div className="flex flex-1 flex-col px-2 pt-3.5 pb-2.5">
      {type && <p className="truncate text-[11px] font-semibold tracking-wider text-purple-600 uppercase">{type}</p>}
      <p className="mt-1 text-lg font-bold leading-snug text-neutral-950 transition-colors group-hover:text-purple-600 sm:text-base sm:leading-snug">
        {post.title}
      </p>
      <p className="mt-1.5 line-clamp-2 text-sm leading-snug text-purple-900/70">{post.excerpt}</p>
      <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Key facts">
        {revenue != null && (
          <li className="rounded-md bg-lime-100 px-2 py-0.5 text-xs font-semibold text-green-800 ring-1 ring-green-700/20 tabular-nums">
            ${revenue.toLocaleString("en-US")}/mo
          </li>
        )}
        {days != null && (
          <li className={`${chip} tabular-nums`}>
            {cardTime(days).value} {cardTime(days).label}
          </li>
        )}
        {channel && <li className={chip}><span className="sr-only">First customer </span>via {channel}</li>}
        {tools.map((t) => (
          <li key={t} className={chip}>{t}</li>
        ))}
      </ul>
      <div className="mt-auto flex items-center gap-2 pt-3.5 text-xs">
        <FounderPhoto post={post} className="size-7! text-[10px]!" />
        <span className="min-w-0 truncate font-semibold text-purple-900">{post.founder}</span>
        <span className="ml-auto shrink-0 text-purple-900/60">{readingMinutes(post.body)} min read</span>
      </div>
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
  const [post, images, card, live, all] = await Promise.all([
    getPublishedPost(slug),
    getSectionImages(slug),
    getCardFacts(slug),
    getLiveLinks(),
    getPublishedPosts(),
  ]);
  if (!post) notFound();
  // Other founders' faces for the signup modal.
  const photos = all.flatMap((p) => (p.slug !== post.slug && p.founder_photo ? [p.founder_photo] : []));

  const blocks = parseBody(post.body);
  const ideaAt = blocks.findIndex((b) => b.type === "h2" && b.text.trim().toLowerCase() === "finding the idea");
  const ideaStart = ideaAt === -1 ? undefined : blocks[ideaAt + 1];
  const idea = ideaStart?.type === "p" ? ideaStart.text : null;
  const faq = faqFromBlocks(blocks);
  const sections = blocks.flatMap((b) => (b.type === "h2" ? [{ id: headingId(b.text), text: b.text }] : []));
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
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: site.name, item: site.url },
        { "@type": "ListItem", position: 2, name: "Stories", item: `${site.url}/stories` },
        { "@type": "ListItem", position: 3, name: post.product_name, item: url },
      ],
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
    <div data-story className="mt-5 lg:mt-0 lg:grid lg:grid-cols-[205px_minmax(0,760px)] lg:justify-between lg:gap-[24px]">
    <StartAtTop />
    {/* Desktop: the sections stay in view on the left while reading. */}
    <aside className="hidden lg:block">
      {sections.length > 1 && (
        <div className="sticky top-[81px] max-h-[calc(100vh-97px)] overflow-y-auto">
          <StoryContents sections={sections} />
        </div>
      )}
    </aside>
    <article className="min-w-0 text-neutral-950">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <h1 className="text-[30px] leading-[34px] font-extrabold tracking-tight sm:text-[42px] sm:leading-[46px]">{post.title}</h1>
      <p className="mt-[16px] text-[16px] leading-[24px] text-neutral-600">
        {post.published_at && (
          <>
            <time dateTime={post.published_at}>
              {new Date(post.published_at).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}
            </time>
            {" · "}
          </>
        )}
        {readingMinutes(post.body)} min read
        {isToldByFounder(blocks) && <> · Told by {post.founder}, edited by {site.name}</>}
      </p>

      {/* Every article opens the same way: title, date, card, then text. Images come inside the story. */}
      <FounderCard post={post} card={card} idea={idea} live={live} className="mt-[18px]" />
      <ShareButtons url={url} title={post.title} className="mt-[16px]" />

      {/* High up, because the video cards on the home page link here. */}
      {post.youtube_id && (
        <section className="mt-8" aria-label="Video interview">
          <YouTubeEmbed id={post.youtube_id} title={`Video interview with ${post.founder}`} />
        </section>
      )}

      {sections.length > 1 && (
        <div className="mt-6 lg:hidden">
          <StoryContents sections={sections} collapsible />
        </div>
      )}

      <div className="mt-[45px]">
        <ArticleBody
          blocks={blocks}
          images={images}
          share={{ url }}
          founder={post.founder}
          productName={post.product_name}
          workspacePhoto={post.workspace_photo}
          productImage={post.product_image}
        />
        <NewsletterSlot />
        <LearnMore post={post} />
      </div>

      <MoreStories post={post} live={live} />
      <ReadingTracker slug={post.slug} photos={photos} />
    </article>

    </div>
  );
}
