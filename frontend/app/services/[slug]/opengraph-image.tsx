import { siteConfig } from "@/config/site";
import {
  getServiceCategory,
  serviceCategories,
} from "@/data/service-categories";
import { getServicePage, standaloneServicePages } from "@/data/service-pages";
import { ogSize, renderOgImage } from "@/lib/server/og-image";

export const alt = `${siteConfig.name} service`;
export const size = ogSize;
export const contentType = "image/png";

export function generateStaticParams() {
  return [
    ...serviceCategories.map((s) => ({ slug: s.id })),
    ...standaloneServicePages.map((s) => ({ slug: s.slug })),
  ];
}

/** Per-service social card, generated at build time. */
export default async function ServiceOpenGraphImage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const category = getServiceCategory(slug);
  const detail = getServicePage(slug);
  const service = category
    ? category
    : detail
      ? { name: detail.name, description: detail.summary }
      : undefined;
  return renderOgImage({
    kicker: "Our services",
    headline: (
      <span style={{ maxWidth: 1040 }}>{service?.name ?? siteConfig.name}</span>
    ),
    subline: service?.description ?? siteConfig.metaDescription,
  });
}
