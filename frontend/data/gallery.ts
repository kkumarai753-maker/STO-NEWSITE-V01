import { liveDemos } from "@/data/templates";

/**
 * The /gallery page: everything here is our own work. Website and software
 * items are screenshots of our live projects (from data/templates.ts); social
 * posts are original designs made for Sunrise Tech Origin, carrying our logo,
 * website, email and phone. Never add other brands' designs here.
 */
export type GalleryKind = "Website templates" | "Software templates" | "Social media templates";
export const galleryKinds: GalleryKind[] = ["Website templates", "Software templates", "Social media templates"];

export type GalleryItem = {
  id: string;
  kind: GalleryKind;
  title: string;
  caption: string;
  image: string;
  alt: string;
  /** Live project link (websites and software). */
  href?: string;
  /** Full-size image to download (social posts). */
  download?: string;
  login?: boolean;
};

const projectItems: GalleryItem[] = liveDemos
  .filter((d): d is typeof d & { image: string } => Boolean(d.image))
  .map((d) => ({
    id: d.id,
    kind: d.group === "Websites" ? "Website templates" : "Software templates",
    title: d.name,
    caption: d.category,
    image: d.image,
    alt: d.imageAlt,
    href: d.url,
    login: d.login,
  }));

const social = (id: string, title: string, caption: string, alt: string): GalleryItem => ({
  id,
  kind: "Social media templates",
  title,
  caption,
  image: `/gallery/social/${id}.webp`,
  download: `/gallery/social/${id}.jpg`,
  alt,
});

const socialItems: GalleryItem[] = [
  social("website-enquiries", "A website that brings enquiries", "Service post · Website development", "Navy post: 'A website that brings enquiries, not just visitors.' with three numbered points and Sunrise Tech Origin contact details."),
  social("ai-reply-first", "Let an AI agent reply first", "Service post · AI automation", "Light post: 'Let an AI agent reply first. Your team closes the sale.' with an example chat between a customer and an AI agent."),
  social("crm-one-place", "Every lead in one place", "Product post · Business software", "Navy post: 'Every lead, follow-up and task in one place.' with a screenshot of the Sunrise Team CRM."),
  social("social-plan", "Post with a plan", "Service post · Social media marketing", "Light post: 'Post with a plan, not in a panic.' with a seven-day content calendar."),
  social("local-website-checklist", "Website checklist", "Tip post · Carousel cover", "White post: 'Before you pay for a website, ask for these three.' with a three-point checklist."),
  social("built-mate-electricals", "Recently built: online store", "Portfolio post · E-commerce", "Light post: 'An online store for an electrical shop in Hingna.' with a screenshot of the Mate Electricals store."),
  social("english-teacher-ai", "English Teacher AI", "Product post · AI product", "Navy post: 'Practise spoken English with an AI coach.' with a screenshot of English Teacher AI."),
  social("built-gym", "Recently built: gym website", "Portfolio post · Fitness", "White post: 'A gym website that books trial sessions.' with a screenshot of the Titan Fitness Club website."),
  social("lets-talk", "Let's talk", "Contact post", "Blue post: 'Have a project in mind? Let's talk.' with phone, email and website."),
];

export const galleryItems: GalleryItem[] = [...projectItems, ...socialItems];
