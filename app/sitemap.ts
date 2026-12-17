import type { MetadataRoute } from "next";
import { getLiveFacetHubs, getLiveHubs } from "./lib/hubs";
import { getPublishedPosts } from "./lib/posts";
import { site } from "./lib/site";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const pages: MetadataRoute.Sitemap = ["", "/stories", "/channels", "/share-your-story", "/about", "/newsletter"].map((path) => ({
    url: `${site.url}${path}`,
    changeFrequency: "weekly",
    priority: path === "" ? 1 : 0.7,
  }));

  const stories: MetadataRoute.Sitemap = (await getPublishedPosts().catch(() => [])).map((p) => ({
    url: `${site.url}/stories/${p.slug}`,
    lastModified: p.published_at ?? undefined,
    changeFrequency: "monthly",
    priority: 0.8,
  }));

  const live = [...(await getLiveHubs()), ...(await getLiveFacetHubs("type")), ...(await getLiveFacetHubs("tool"))];
  const hubs: MetadataRoute.Sitemap = live.map((h) => ({
    url: `${site.url}${h.path}`,
    lastModified: h.updatedAt ?? undefined,
    changeFrequency: "weekly",
    priority: 0.8,
  }));

  return [...pages, ...hubs, ...stories];
}
