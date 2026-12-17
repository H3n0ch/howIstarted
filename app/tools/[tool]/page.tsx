import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { FacetHubPage } from "../../components/FacetHubPage";
import { getFacetHub, HUB_TOOLS, type FacetHub } from "../../lib/hubs";
import { site } from "../../lib/site";

// One page per tool ("Lovable: 4 founders who built a paying product with it"), built from the published stories.
// Live rule: hubs.ts.

/** Makes an unknown address wait for its result, so it answers with a real 404 instead of 200 and "not found". */
export const ensureStatic = "navigation";

/** All tools, also those without stories: they are a 404 until the first one is published. */
export function generateStaticParams() {
  return HUB_TOOLS.map((tool) => ({ tool }));
}

const founders = (hub: FacetHub) => `${hub.posts.length} ${hub.posts.length === 1 ? "founder" : "founders"}`;
const headline = (hub: FacetHub) => `${hub.name}: ${founders(hub)} who built a paying product with it`;

function description(hub: FacetHub) {
  return `Real businesses built with ${hub.name}: what the founders made, which tools they used with it and how they got their first paying customer.`;
}

export async function generateMetadata({ params }: PageProps<"/tools/[tool]">): Promise<Metadata> {
  const hub = await getFacetHub("tool", (await params).tool);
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

export default async function ToolPage({ params }: PageProps<"/tools/[tool]">) {
  const hub = await getFacetHub("tool", (await params).tool);
  if (!hub) notFound();
  return (
    <FacetHubPage
      hub={hub}
      eyebrow="Built with"
      headline={headline(hub)}
      intro={`These founders built a product people pay for with ${hub.name}. Here is what they made, what they used next to it and how the first customer came.`}
    />
  );
}
