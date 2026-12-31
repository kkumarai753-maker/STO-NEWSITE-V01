/**
 * Shapes of the website content edited in the admin panel. They mirror the
 * backend schemas (backend/app/schemas/content.py), which validate every save.
 * Safe on server and client.
 */

export type SocialIcon =
  | "instagram"
  | "facebook"
  | "linkedin"
  | "x"
  | "threads"
  | "whatsapp"
  | "youtube"
  | "website"
  | "email";

export type BusinessInfo = {
  email: string;
  phone: string;
  whatsapp_number: string;
  whatsapp_message: string;
  location: string;
  hours: string;
  socials: { label: string; icon: SocialIcon; href: string }[];
};

export type HeroSlide = {
  image: string;
  focus_mobile: string;
  focus_desktop: string;
  label: string;
  title: string;
  description: string;
  button: string;
  href: string;
};

export type HeroSettings = { slides: HeroSlide[]; seconds: number };

export type FormSettings = {
  topics: { label: string }[];
  /** Heading above name, email and phone. */
  details_heading: string;
  contact_heading: string;
  contact_intro: string;
  message_label: string;
  message_placeholder: string;
  submit_label: string;
  thank_you: string;
  phone_required: boolean;
};

export type FormSource = "contact" | "home" | "proposal" | "callback" | "feedback" | "website";

export type NotificationSettings = {
  enabled: boolean;
  recipient: string;
  forms: FormSource[];
  /** Automatic thank-you email to the customer; {name} becomes their name. */
  auto_reply: boolean;
  auto_reply_forms: FormSource[];
  auto_reply_subject: string;
  auto_reply_message: string;
};

export type ServiceIcon =
  | "building"
  | "cart"
  | "image"
  | "calendar"
  | "graduation"
  | "home"
  | "users"
  | "layers"
  | "badge"
  | "receipt"
  | "box"
  | "monitor"
  | "message"
  | "workflow"
  | "plug"
  | "cpu"
  | "sparkles"
  | "video"
  | "megaphone"
  | "trending";

export type ServiceCard = { name: string; text: string; icon: ServiceIcon; href: string };

export type ServiceCategory = {
  label: string;
  title: string;
  intro: string;
  photo: string;
  /** A second picture (marketing: the second phone). */
  photo_2: string;
  focus: string;
  badge: string;
  caption: string;
  button: string;
  href: string;
  items: ServiceCard[];
};

export type HomeServices = {
  kicker: string;
  title: string;
  title_accent: string;
  intro: string;
  guide_photo: string;
  guide_text: string;
  guide_button: string;
  website: ServiceCategory;
  software: ServiceCategory;
  ai: ServiceCategory;
  marketing: ServiceCategory;
  partner: {
    show: boolean;
    label: string;
    title: string;
    text: string;
    chips: { label: string }[];
    button: string;
    href: string;
    note: string;
  };
};

export type Settings = {
  business: BusinessInfo;
  hero: HeroSettings;
  forms: FormSettings;
  notifications: NotificationSettings;
  home_services: HomeServices;
  happy_clients: HappyClientsSettings;
  offers_section: OffersSettings;
  feedback_page: FeedbackPageSettings;
  reels_section: ReelsSettings;
  international: InternationalSettings;
};
export type SettingKey = keyof Settings;

/** Visitors from outside India: country switcher, price display and the Arabic version. */
export type InternationalSettings = {
  show_switcher: boolean;
  arabic_enabled: boolean;
  /** Shown instead of prices to visitors outside India. */
  quote_label: string;
  quote_label_ar: string;
};

export type GalleryKind = "Website templates" | "Software templates" | "Social media templates";

export type GalleryDoc = {
  kind: GalleryKind;
  title: string;
  caption: string;
  image: string;
  alt: string;
  href: string;
  download: string;
  login: boolean;
};

export type BlogDoc = {
  slug: string;
  category: string;
  title: string;
  intro: string;
  cover: string;
  published_on: string | null;
  sections: { title: string; body: string }[];
};

export type FaqTopic = "services" | "ai" | "payments" | "process" | "ownership" | "working";

export type FaqDoc = {
  topic: FaqTopic;
  question: string;
  answer: string;
  links: { label: string; href: string }[];
};

export type TestimonialDoc = {
  quote: string;
  name: string;
  role: string;
  company: string;
  photo: string;
  project: string;
  rating: number;
  website: string;
};

export type OfferKind = "Offer" | "Festival" | "Event";

export type OfferDoc = {
  kind: OfferKind;
  title: string;
  text: string;
  image: string;
  start_date: string | null;
  end_date: string | null;
  button_label: string;
  button_link: string;
  banner: boolean;
  banner_text: string;
};

export type HappyClientsSettings = {
  kicker: string;
  title: string;
  title_accent: string;
  button_label: string;
  button_link: string;
  max_items: number;
};

export type OffersSettings = { kicker: string; title: string };

export type FeedbackPageSettings = {
  /** Picture above the form (empty = no picture). */
  banner_image: string;
  banner_alt: string;
  kicker: string;
  title: string;
  intro: string;
  box_title: string;
  box_text: string;
  rating_label: string;
  services_label: string;
  services: { value: string }[];
  liked_label: string;
  improve_label: string;
  recommend_label: string;
  consent_label: string;
  button: string;
  thanks_title: string;
  thanks_text: string;
  social_title: string;
  social_text: string;
};

export const REEL_CATEGORIES = ["Client work", "Offers", "Festivals", "Tips", "Events", "Demos", "Behind the scenes"] as const;
export type ReelCategory = (typeof REEL_CATEGORIES)[number];

/** A short video: an uploaded file (Vercel Blob) or a YouTube Shorts / Instagram reel link. */
export type ReelDoc = {
  video: string;
  cover: string;
  caption: string;
  category: ReelCategory;
  button_label: string;
  button_link: string;
  /** Also shown in the row on the home page. */
  home: boolean;
};

export type ReelsSettings = {
  kicker: string;
  title: string;
  intro: string;
  home_button: string;
  home_count: number;
  page_name: string;
  page_bio: string;
  follow_label: string;
  quote_label: string;
  quote_link: string;
};

export const WORK_GROUPS = ["Websites", "AI products", "Business software"] as const;
export type WorkGroup = (typeof WORK_GROUPS)[number];

/** A live project card in "Our work, live on the web" (home page and /templates). */
export type LiveDemoDoc = {
  name: string;
  group: WorkGroup;
  category: string;
  description: string;
  url: string;
  /** Screenshot; empty shows a branded panel with the highlights. */
  image: string;
  image_alt: string;
  /** Small tag, e.g. "Client website" or "Demo website". */
  badge: string;
  /** Up to three short feature chips, separated by commas. */
  highlights: string;
  /** The live link opens a sign-in page. */
  login: boolean;
};

/** One Arabic translation: website text in English, exactly as shown, and its Arabic version. */
export type ArabicPhraseDoc = { english: string; arabic: string };

export type Collections = {
  gallery: GalleryDoc;
  blog: BlogDoc;
  faq: FaqDoc;
  testimonials: TestimonialDoc;
  offers: OfferDoc;
  reels: ReelDoc;
  live_demos: LiveDemoDoc;
  arabic_phrases: ArabicPhraseDoc;
};
export type CollectionKey = keyof Collections;

/** A collection entry as the website reads it (id from the database, or a built-in id). */
export type Entry<K extends CollectionKey> = Collections[K] & { id: string };
