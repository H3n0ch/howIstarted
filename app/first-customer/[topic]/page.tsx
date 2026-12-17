import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { NewsletterForm } from "../../components/NewsletterForm";
import { getHub, getHubTactics, getLiveLinks, HUB_CHANNELS, mostCommon, type Hub } from "../../lib/hubs";
import { site } from "../../lib/site";
import { ShareYourStory } from "../../stories/ShareYourStory";
import { StoryTile } from "../../stories/StoryTile";

// One page per first-customer channel, built from the published stories. The folder is called [topic], not
// [channel], because Next allows one placeholder per level: product types can get pages here later.

/** Makes an unknown address wait for its result, so it answers with a real 404 instead of 200 and "not found". */
export const ensureStatic = "navigation";

/** All channels, also those without stories: they are a 404 until the first one is published. */
export function generateStaticParams() {
  return HUB_CHANNELS.map((topic) => ({ topic }));
}

const headline = (hub: Hub) => `How founders got their first customer from ${hub.name}`;

function description(hub: Hub) {
  const time = hub.time ? ` Usual time to the first payment: ${hub.time}.` : "";
  return `Real stories of founders who got their first paying customer from ${hub.name}, with the messages and posts behind it.${time}`;
}

export async function generateMetadata({ params }: PageProps<"/first-customer/[topic]">): Promise<Metadata> {
  const hub = await getHub((await params).topic);
  if (!hub) return { title: "Page not found" };
  const title = `How to get your first customer from ${hub.name}`;
  const url = `${site.url}${hub.path}`;
  return {
    title,
    description: description(hub),
    alternates: { canonical: url },
    openGraph: { type: "website", siteName: site.name, title, description: description(hub), url },
    // Too few stories or quotes: you can open it to have a look, but search engines leave it out.
    ...(!hub.live && { robots: { index: false, follow: true } }),
  };
}

const lowerFirst = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

/** The answer right at the top. Says only what the founders answered themselves. */
function ShortAnswer({ hub, tactics }: { hub: Hub; tactics: string[] }) {
  return (
    <p className="mt-5 max-w-3xl text-lg leading-relaxed text-purple-900/80 sm:text-xl sm:leading-relaxed">
      {hub.time
        ? `For founders whose first paying customer came from ${hub.name}, the first payment usually took ${hub.time}. `
        : `These founders got their first paying customer from ${hub.name}. `}
      {tactics.length > 0 && (
        <>
          What worked for more than one of them: {lowerFirst(tactics[0])}
          {tactics[1] && `, or ${lowerFirst(tactics[1])}`}.{" "}
        </>
      )}
      Below is what they wrote, and the full story behind each one.
    </p>
  );
}

function NewsletterBox({ channel, className = "" }: { channel: string; className?: string }) {
  return (
    <aside aria-label="Newsletter" className={`card-plain rounded-3xl p-6 sm:p-8 ${className}`}>
      <p className="mb-4 text-xl font-extrabold">Get one new first-customer story every week</p>
      <NewsletterForm source={`hub-${channel}`} />
    </aside>
  );
}

export default async function HubPage({ params }: PageProps<"/first-customer/[topic]">) {
  const hub = await getHub((await params).topic);
  if (!hub) notFound();
  const [tactics, live] = await Promise.all([getHubTactics(hub), getLiveLinks()]);
  const others = [...live.channel.values()].filter((h) => h.channel !== hub.channel);
  // What these founders built and built it with, where that page is live.
  const related = [
    ...mostCommon(hub.posts.map((p) => p.product_type)).flatMap(({ value }) => {
      const h = live.type.get(value);
      return h ? [{ path: h.path, text: `${h.name} ideas that make money` }] : [];
    }),
    ...mostCommon(hub.posts.flatMap((p) => p.tools)).flatMap(({ value }) => {
      const h = live.tool.get(value);
      return h ? [{ path: h.path, text: `Founders who built with ${h.name}` }] : [];
    }),
  ];
  const url = `${site.url}${hub.path}`;
  const link = "font-semibold text-purple-600 hover:underline";

  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      name: headline(hub),
      description: description(hub),
      url,
      ...(hub.updatedAt && { dateModified: hub.updatedAt }),
      publisher: { "@type": "Organization", name: site.name, url: site.url },
      mainEntity: {
        "@type": "ItemList",
        itemListElement: hub.posts.map((p, i) => ({
          "@type": "ListItem",
          position: i + 1,
          name: p.title,
          url: `${site.url}/stories/${p.slug}`,
        })),
      },
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: site.name, item: site.url },
        { "@type": "ListItem", position: 2, name: "Find your channel", item: `${site.url}/channels` },
        { "@type": "ListItem", position: 3, name: hub.name, item: url },
      ],
    },
  ];

  return (
    <div className="mx-auto max-w-5xl px-5 pt-14 pb-16 sm:pt-20 sm:pb-24">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <p className="label text-purple-600">First customer</p>
      <h1 className="mt-3 text-4xl font-extrabold tracking-tight text-balance sm:text-5xl">{headline(hub)}</h1>
      <ShortAnswer hub={hub} tactics={tactics} />
      {hub.updatedAt && (
        <p className="mt-4 text-sm text-purple-900/70">
          Updated{" "}
          <time dateTime={hub.updatedAt}>
            {new Date(hub.updatedAt).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })}
          </time>
        </p>
      )}

      <NewsletterBox channel={hub.channel} className="mt-10" />

      {hub.quotes.length > 0 && (
        <section className="mt-16">
          <h2 className="text-2xl font-extrabold sm:text-3xl">What they wrote</h2>
          <ul className="mt-6 grid gap-5 md:grid-cols-2">
            {hub.quotes.map(({ post, text }) => (
              <li key={post.slug} className="card-plain flex flex-col rounded-3xl p-6">
                <blockquote className="text-lg leading-relaxed whitespace-pre-line">{text}</blockquote>
                <p className="mt-auto pt-5 text-sm text-purple-900/70">
                  From the story of{" "}
                  <Link href={`/stories/${post.slug}`} className={link}>
                    {post.product_name}
                  </Link>
                </p>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="mt-16">
        <h2 className="text-2xl font-extrabold sm:text-3xl">The full stories</h2>
        <ul className="mt-6 grid gap-6 md:grid-cols-2 lg:gap-8">
          {hub.posts.map((p) => (
            <li key={p.slug}>
              <StoryTile post={p} />
            </li>
          ))}
        </ul>
      </section>

      <nav aria-label="Other channels" className="mt-16">
        <h2 className="text-2xl font-extrabold">Not sure {hub.name} is right for you?</h2>
        <ul className="mt-4 flex flex-col gap-2">
          {others.map((h) => (
            <li key={h.channel}>
              <Link href={h.path} className={link}>
                First customers from {h.name} →
              </Link>
            </li>
          ))}
          <li>
            <Link href="/channels" className={link}>
              Find the channel that fits your idea →
            </Link>
          </li>
        </ul>
      </nav>

      {related.length > 0 && (
        <nav aria-label="What they built" className="mt-12">
          <h2 className="text-2xl font-extrabold">What these founders built</h2>
          <ul className="mt-4 flex flex-col gap-2">
            {related.map((r) => (
              <li key={r.path}>
                <Link href={r.path} className={link}>
                  {r.text} →
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}

      <NewsletterBox channel={hub.channel} className="mt-16" />
      <ShareYourStory className="mt-10" />
    </div>
  );
}
