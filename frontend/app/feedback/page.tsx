import { FeedbackForm } from "@/components/feedback/feedback-form";
import { getSetting } from "@/lib/server/content";
import { pageMetadata } from "@/lib/seo";

/** A client feedback form: kept out of search results (noindex, follow). */
export const metadata = pageMetadata("/feedback");

/** The Server Action saves via the backend, which may need time to wake from sleep. */
export const maxDuration = 60;

export default async function FeedbackPage() {
  const copy = await getSetting("feedback_page");
  return (
    <section className="bg-[#F5F8FD] pt-[calc(var(--nav-height)+clamp(2rem,5vw,4rem))] pb-20">
      <div className="container-page">
        <FeedbackForm copy={copy} />
      </div>
    </section>
  );
}
