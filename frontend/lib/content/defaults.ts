import { siteConfig } from "@/config/site";
import { articles } from "@/data/blog";
import { faqs } from "@/data/faq";
import { galleryItems } from "@/data/gallery";
import { builtInHero } from "@/data/hero";
import { builtInHomeServices } from "@/data/home-services";
import { serviceCategories } from "@/data/service-categories";
import type { CollectionKey, Collections, Entry, Settings, SettingKey, SocialIcon } from "./types";

/**
 * The content built into the code, in the same shape the admin panel saves.
 * The website falls back to it whenever nothing is saved (or the backend is
 * down), and the admin panel offers it as the starting point for editing.
 */
export const builtInSettings: Settings = {
  business: {
    email: siteConfig.contact.email,
    phone: siteConfig.contact.phone,
    whatsapp_number: siteConfig.whatsapp.number,
    whatsapp_message: siteConfig.whatsapp.defaultMessage,
    location: siteConfig.contact.location,
    hours: siteConfig.contact.hours,
    socials: siteConfig.socials.map((s) => ({ label: s.label, icon: s.icon as SocialIcon, href: s.href })),
  },
  hero: builtInHero,
  home_services: builtInHomeServices,
  happy_clients: {
    kicker: "Happy clients",
    title: "Businesses we've built for,",
    title_accent: "in their words",
    button_label: "See our work",
    button_link: "/gallery",
    max_items: 6,
  },
  offers_section: { kicker: "Offers & events", title: "What's new at Sunrise" },
  feedback_page: {
    banner_image: "/images/feedback/feedback-banner.webp",
    banner_alt: "Your feedback matters: Sunrise Tech Origin",
    kicker: "Your feedback",
    title: "How did we do?",
    intro: "Two minutes of your time helps us serve you and other businesses better. Every answer is read by our team.",
    box_title: "Loved working with us?",
    box_text:
      "Tick \u201cYou may show my feedback\u201d and you could be featured in our Happy clients section, with a link to your website.",
    rating_label: "Overall, how happy are you?",
    services_label: "Which service did you use?",
    services: ["Website", "Software / CRM", "AI tools", "Social media & ads", "Other"].map((value) => ({ value })),
    liked_label: "What did you like most?",
    improve_label: "What could we do better?",
    recommend_label: "How likely are you to recommend us to a friend? (0\u201310)",
    consent_label: "You may show my feedback on sunrisetechorigin.com with my name and business.",
    button: "Send feedback",
    thanks_title: "Thank you, {name}!",
    thanks_text: "Your feedback reached our team. It means a lot to us, and we read every word.",
    social_title: "Stay connected with Sunrise Tech Origin",
    social_text: "Offers, festival greetings and our latest work, first on our social pages.",
  },
  forms: {
    topics: serviceCategories.map((c) => ({ label: c.name })),
    details_heading: "Your contact details",
    contact_heading: "What can we help with?",
    contact_intro: "Pick any that apply",
    message_label: "Your idea, goal or problem",
    message_placeholder: "",
    submit_label: "Send Enquiry",
    thank_you: "",
    phone_required: false,
  },
  notifications: {
    enabled: true,
    recipient: "",
    forms: ["contact", "home", "proposal", "callback", "feedback", "website"],
    auto_reply: true,
    auto_reply_forms: ["contact", "home", "proposal", "callback", "website"],
    auto_reply_subject: "Thank you for contacting Sunrise Tech Origin",
    auto_reply_message: [
      "Dear {name},",
      "",
      "Thank you for contacting Sunrise Tech Origin. We have received your enquiry, and a member of our team will get back to you within 24 hours.",
      "",
      "If your requirement is urgent, simply reply to this email and we will prioritise it.",
      "",
      "Warm regards,",
      "Team Sunrise Tech Origin",
      "https://sunrisetechorigin.com",
    ].join("\n"),
  },
};

const gallery: Entry<"gallery">[] = galleryItems.map((g) => ({
  id: g.id,
  kind: g.kind,
  title: g.title,
  caption: g.caption,
  image: g.image,
  alt: g.alt,
  href: g.href ?? "",
  download: g.download ?? "",
  login: Boolean(g.login),
}));

const blog: Entry<"blog">[] = articles.map((a) => ({
  id: a.slug,
  slug: a.slug,
  category: a.category,
  title: a.title,
  intro: a.intro,
  cover: "",
  published_on: null,
  sections: a.sections.map((s) => ({ title: s.title, body: s.body })),
}));

const faq: Entry<"faq">[] = faqs.map((f) => ({
  id: f.id,
  topic: f.topic,
  question: f.question,
  answer: f.answer,
  links: (f.links ?? []).map((l) => ({ label: l.label, href: l.href })),
}));

/** Built-in testimonials are placeholders and never shown, so the fallback is empty. */
export const builtInCollections: { [K in CollectionKey]: Entry<K>[] } = {
  gallery,
  blog,
  faq,
  testimonials: [],
  offers: [],
};

export function builtInSetting<K extends SettingKey>(key: K): Settings[K] {
  return builtInSettings[key];
}

/** Built-in entries without their ids, ready to import into an empty collection. */
export function importable<K extends CollectionKey>(key: K): Collections[K][] {
  return builtInCollections[key].map((entry) => {
    const doc: Record<string, unknown> = { ...entry };
    delete doc.id;
    return doc as unknown as Collections[K];
  });
}

