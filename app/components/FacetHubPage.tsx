import Link from "next/link";
import type { ReactNode } from "react";
import { channelName } from "../lib/channel-ranking";
import { facetName, getLiveLinks, mostCommon, type FacetHub } from "../lib/hubs";
import { site } from "../lib/site";
import { ShareYourStory } from "../stories/ShareYourStory";
import { StoryTile } from "../stories/StoryTile";
import { NewsletterForm } from "./NewsletterForm";

// The body of /ideas/<type> and /tools/<tool>: built only from the published stories, like the channel pages.

type Item = { label: string; href?: string; count: number };

const link = "font-semibold text-purple-600 hover:underline";

function NewsletterBox({ source, className = "" }: { source: string; className?: string }) {
  return (
    <aside aria-label="Newsletter" className={`card-plain rounded-3xl p-6 sm:p-8 ${className}`}>
      <p className="mb-4 text-xl font-extrabold">Get one new founder story every week</p>
      <NewsletterForm source={source} />
    </aside>
  );
}

/** One column of the facts block, the most common first, linked when that page is live. */
function Column({ title, items }: { title: string; items: Item[] }) {
  if (items.length === 0) return null;
  return (
    <div>
      <h3 className="label text-purple-900/70">{title}</h3>
      <ul className="mt-2 flex flex-col gap-1">
        {items.map((i) => (
          <li key={i.label}>
            {i.href ? <Link href={i.href} className={link}>{i.label}</Link> : <span className="font-semibold">{i.label}</span>}
            <span className="text-purple-900/60"> · {i.count} {i.count === 1 ? "story" : "stories"}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export async function FacetHubPage({ hub, eyebrow, headline, intro }: { hub: FacetHub; eyebrow: string; headline: string; intro: ReactNode }) {
  const live = await getLiveLinks();
  const url = `${site.url}${hub.path}`;
  const source = `hub-${hub.kind}-${hub.value}`;

  const channels: Item[] = mostCommon(hub.posts.map((p) => p.channel)).map(({ value, count }) => ({
    label: channelName(value),
    href: live.channel.get(value)?.path,
    count,
  }));
  const types: Item[] = mostCommon(hub.posts.map((p) => p.product_type)).map(({ value, count }) => ({
    label: facetName("type", value),
    href: live.type.get(value)?.path,
    count,
  }));
  const tools: Item[] = mostCommon(hub.posts.flatMap((p) => p.tools))
    .filter(({ value }) => !(hub.kind === "tool" && value === hub.value))
    .map(({ value, count }) => ({ label: facetName("tool", value), href: live.tool.get(value)?.path, count }));
  const top = (items: Item[]) => items.slice(0, 4);

  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      name: headline,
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
        { "@type": "ListItem", position: 2, name: "Stories", item: `${site.url}/stories` },
        { "@type": "ListItem", position: 3, name: hub.name, item: url },
      ],
    },
  ];

  return (
    <div className="mx-auto max-w-5xl px-5 pt-14 pb-16 sm:pt-20 sm:pb-24">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <p className="label text-purple-600">{eyebrow}</p>
      <h1 className="mt-3 text-4xl font-extrabold tracking-tight text-balance sm:text-5xl">{headline}</h1>
      <p className="mt-5 max-w-3xl text-lg leading-relaxed text-purple-900/80 sm:text-xl sm:leading-relaxed">{intro}</p>
      {hub.updatedAt && (
        <p className="mt-4 text-sm text-purple-900/70">
          Updated{" "}
          <time dateTime={hub.updatedAt}>
            {new Date(hub.updatedAt).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })}
          </time>
        </p>
      )}

      <section aria-label="What these founders have in common" className="card-plain mt-10 grid gap-6 rounded-3xl p-6 sm:grid-cols-3 sm:p-8">
        <Column title="First customer from" items={top(channels)} />
        {hub.kind === "tool" && <Column title="What they built" items={top(types)} />}
        <Column title={hub.kind === "tool" ? "Used together with" : "Built with"} items={top(tools)} />
        {hub.time && (
          <div>
            <h3 className="label text-purple-900/70">Usual time to the first payment</h3>
            <p className="mt-2 font-semibold">{hub.time}</p>
          </div>
        )}
      </section>

      <NewsletterBox source={source} className="mt-10" />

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

      {hub.quotes.length > 0 && (
        <section className="mt-16">
          <h2 className="text-2xl font-extrabold sm:text-3xl">How they got their first customer</h2>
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

      <nav aria-label="More pages" className="mt-16">
        <h2 className="text-2xl font-extrabold">Keep exploring</h2>
        <ul className="mt-4 flex flex-col gap-2">
          {[...live.type.values(), ...live.tool.values()]
            .filter((h) => h.path !== hub.path)
            .map((h) => (
              <li key={h.path}>
                <Link href={h.path} className={link}>
                  {h.kind === "type" ? `${h.name} ideas that make money` : `Founders who built with ${h.name}`} →
                </Link>
              </li>
            ))}
          <li>
            <Link href="/channels" className={link}>Find the channel for your first customer →</Link>
          </li>
          <li>
            <Link href="/stories" className={link}>All founder stories →</Link>
          </li>
        </ul>
      </nav>

      <NewsletterBox source={source} className="mt-16" />
      <ShareYourStory className="mt-10" />
    </div>
  );
}
