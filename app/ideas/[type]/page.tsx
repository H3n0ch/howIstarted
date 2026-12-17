import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { FacetHubPage } from "../../components/FacetHubPage";
import { getFacetHub, HUB_TYPES, type FacetHub } from "../../lib/hubs";
import { site } from "../../lib/site";

// One page per product type ("SaaS ideas that make money"), built from the published stories. Live rule: hubs.ts.

/** Makes an unknown address wait for its result, so it answers with a real 404 instead of 200 and "not found". */
export const ensureStatic = "navigation";

/** All types, also those without stories: they are a 404 until the first one is published. */
export function generateStaticParams() {
  return HUB_TYPES.map((type) => ({ type }));
}

const stories = (hub: FacetHub) => `${hub.posts.length} real founder ${hub.posts.length === 1 ? "story" : "stories"}`;
const headline = (hub: FacetHub) => `${hub.name} ideas that make money: ${stories(hub)}`;

function description(hub: FacetHub) {
  const time = hub.time ? ` Usual time to the first payment: ${hub.time}.` : "";
  return `${hub.name} businesses that real founders built and sell, with how they got their first paying customer and what it earns.${time}`;
}

export async function generateMetadata({ params }: PageProps<"/ideas/[type]">): Promise<Metadata> {
  const hub = await getFacetHub("type", (await params).type);
  if (!hub) return { title: "Page not found" };
  const title = headline(hub);
  const url = `${site.url}${hub.path}`;
  return {
    title,
    description: description(hub),
    alternates: { canonical: url },
    openGraph: { type: "website", siteName: site.name, title, description: description(hub), url },
    // Too few stories: you can open it to have a look, but search engines leave it out.
    ...(!hub.live && { robots: { index: false, follow: true } }),
  };
}

export default async function IdeasPage({ params }: PageProps<"/ideas/[type]">) {
  const hub = await getFacetHub("type", (await params).type);
  if (!hub) notFound();
  return (
    <FacetHubPage
      hub={hub}
      eyebrow="Business ideas"
      headline={headline(hub)}
      intro={`Every idea on this page is a ${hub.name.toLowerCase()} business that someone already built and gets paid for. Here is what they built, where the first customer came from and how long it took.`}
    />
  );
}
