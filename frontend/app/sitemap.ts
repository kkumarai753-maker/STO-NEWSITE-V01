import type { MetadataRoute } from "next";
import { blogArticlePage, indexablePages } from "@/config/pages";
import { getCollection } from "@/lib/server/content";
import { absoluteUrl, isIndexable, siteConfig } from "@/config/site";

/**
 * Every indexable page from config/pages.ts. `lastModified` is the date the
 * page's content last changed (not the build time), so search engines can
 * trust it. Non-production deployments publish an empty sitemap.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if (!isIndexable) return [];
  // Articles added in the admin panel aren't in config/pages.ts.
  // Articles come from the admin panel (or the built-in list): drop built-in ones that were removed.
  const articles = (await getCollection("blog")).map(blogArticlePage);
  const live = new Set(articles.map((p) => p.path));
  const pages = indexablePages.filter((p) => !p.path.startsWith("/blog/") || live.has(p.path));
  const known = new Set(pages.map((p) => p.path));
  return [...pages, ...articles.filter((p) => !known.has(p.path))].map((page) => ({
    url: page.path === "/" ? siteConfig.url : absoluteUrl(page.path),
    lastModified: page.updated,
    changeFrequency: page.changeFrequency,
    priority: page.priority,
  }));
}
