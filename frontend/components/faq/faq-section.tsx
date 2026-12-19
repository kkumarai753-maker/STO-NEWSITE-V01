import Link from "next/link";
import { JsonLd } from "@/components/seo/json-ld";
import { ButtonArrow } from "@/components/ui/button";
import { SectionHeading } from "@/components/ui/section-heading";
import { homeFaqs } from "@/data/faq";
import { builtInCollections } from "@/lib/content/defaults";
import { getCollection } from "@/lib/server/content";
import { faqJsonLd } from "@/lib/seo";
import { FaqList } from "./faq-list";

/** Home FAQ (Server Component): pinned heading on the left, answers on the right. */
export async function FaqSection() {
  const all = await getCollection("faq");
  // Built-in: the chosen eight. Edited in the admin: the first eight in the admin's order.
  const faqs = all === builtInCollections.faq ? homeFaqs : all.slice(0, 8);
  return (
    <section id="faq" aria-labelledby="faq-title" className="section-y section-white relative">
      <JsonLd graph={[faqJsonLd(faqs, "/")]} />
      <div className="container-page grid gap-12 lg:grid-cols-12 lg:gap-12">
        <div className="lg:col-span-4">
          <div className="lg:sticky lg:top-[calc(var(--nav-height)+3rem)]">
            <SectionHeading
              id="faq-title"
              eyebrow="FAQ"
              title={
                <>
                  Questions, <em>answered.</em>
                </>
              }
              description="Straight answers about what we build and how we work."
            >
              <Link
                href="/faq"
                className="group/button mt-6 inline-flex items-center gap-2 rounded-sm text-[0.9375rem] font-medium text-text underline decoration-line-strong underline-offset-[0.35em] transition-colors hover:text-primary hover:decoration-primary"
              >
                All frequently asked questions
                <ButtonArrow />
              </Link>
            </SectionHeading>
          </div>
        </div>

        <div className="lg:col-span-8" data-reveal="">
          <FaqList items={faqs} name="home-faq" />
        </div>
      </div>
    </section>
  );
}
