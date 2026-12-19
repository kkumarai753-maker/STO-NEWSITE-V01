import { SectionHeading } from "@/components/ui/section-heading";
import { testimonials } from "@/data/testimonials";
import { getCollection } from "@/lib/server/content";
import { AnimatedTestimonials } from "./animated-testimonials";

/**
 * Only verified testimonials are ever shown: those added in the admin panel, or
 * entries in data/testimonials.ts marked as real. Placeholders never render.
 */
export async function TestimonialsSection() {
  const saved = await getCollection("testimonials");
  const verified = saved.length
    ? saved.map((t) => ({ ...t, photo: t.photo || undefined, isPlaceholder: false }))
    : testimonials.filter((t) => !t.isPlaceholder);
  if (verified.length === 0) return null;
  return (
    <section id="testimonials" aria-labelledby="testimonials-title" className="section-y section-tint relative">
      <div className="container-page">
        <SectionHeading id="testimonials-title" eyebrow="Testimonials" title={<>What clients <em>say.</em></>} />
        <div className="mt-14 lg:mt-20" data-reveal="">
          <AnimatedTestimonials testimonials={verified} />
        </div>
      </div>
    </section>
  );
}
