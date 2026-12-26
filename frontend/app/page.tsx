import { ReelsRow } from "@/components/reels/reels-row";
import { Hero } from "@/components/hero/hero";
import { CallbackSection } from "@/components/callback/callback-section";
import { TemplateGallery } from "@/components/templates/template-gallery";
import { HomeServices } from "@/components/home/home-services";
import { HappyClients } from "@/components/home/happy-clients";
import { OffersSection } from "@/components/offers/offers-section";
import { PartnershipSection } from "@/components/home/partnership-section";
import { FaqSection } from "@/components/faq/faq-section";
import { ContactSection } from "@/components/contact/contact-section";
import { PageSchema } from "@/components/seo/json-ld";
import { pageMetadata } from "@/lib/seo";
export const metadata = pageMetadata("/", { ownImage: true });
export const maxDuration = 60;
export default function HomePage() {
  return (
    <>
      <PageSchema path="/" />
      <Hero />
      <OffersSection />
      <HomeServices />
      <HappyClients />
      <ReelsRow />
      <TemplateGallery />
      <CallbackSection />
      <PartnershipSection />
      <FaqSection />
      <ContactSection />
    </>
  );
}
