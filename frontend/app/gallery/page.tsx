import Link from "next/link";
import { GalleryGrid } from "@/components/gallery/gallery-grid";
import { getCollection } from "@/lib/server/content";
import { PageSchema } from "@/components/seo/json-ld";
import { Button, ButtonArrow } from "@/components/ui/button";
import { PageHero } from "@/components/ui/page-hero";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata("/gallery");

/**
 * Gallery (Server Component shell). Website and software templates from our
 * live projects, plus original social media posts designed for the brand.
 */
export default async function GalleryPage() {
  return (
    <>
      <PageSchema path="/gallery" />
      <PageHero
        eyebrow="Gallery"
        path="/gallery"
        title="Website, software and social media templates."
        lead="Screens from the websites and software we have built, and social media posts we design. Open any project live, or download a post to see the quality you can expect for your brand."
        actions={
          <Button asChild size="lg">
            <Link href="/build-your-proposal">
              Start your project
              <ButtonArrow />
            </Link>
          </Button>
        }
      />
      <section aria-label="Gallery" className="py-12 sm:py-16">
        <div className="container-page">
          <GalleryGrid items={await getCollection("gallery")} />
          <p className="mt-10 max-w-2xl text-xs leading-relaxed text-text-subtle">
            Everything here is our own work. Software screenshots use sample data, never client data. Concept demos show what we can build for a business like yours.
          </p>
        </div>
      </section>
    </>
  );
}
