import type { MetadataRoute } from "next";
import { getPublishedPosts } from "./lib/posts";
import { site } from "./lib/site";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const pages: MetadataRoute.Sitemap = ["", "/stories", "/channels", "/apply", "/about", "/newsletter"].map((path) => ({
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

  return [...pages, ...stories];
}
