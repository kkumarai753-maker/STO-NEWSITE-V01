/**
 * What each editable part of the website looks like in the admin panel: its
 * fields (rendered by components/admin/content/content-form.tsx), titles and
 * help text. Safe on server and client. Field names match lib/content/types.ts.
 */
import { REEL_CATEGORIES, type CollectionKey, type SettingKey } from "./types";

type Base = { name: string; label: string; hint?: string; required?: boolean; wide?: boolean };

export type FieldSpec =
  | (Base & { type: "text" | "url" | "email" | "tel"; placeholder?: string; max?: number })
  | (Base & { type: "textarea"; rows?: number; max?: number; placeholder?: string })
  | (Base & { type: "number"; min: number; max: number })
  | (Base & { type: "checkbox" })
  | (Base & { type: "date" })
  | (Base & { type: "select"; options: { value: string; label: string }[] })
  | (Base & { type: "checkboxes"; options: { value: string; label: string }[] })
  | (Base & { type: "image" })
  /** A video: upload (Vercel Blob) or a YouTube Shorts / Instagram reel link. */
  | (Base & { type: "video" })
  | (Base & { type: "focus" })
  | (Base & {
      /** A box of fields saved as one nested object (e.g. one service category). */
      type: "group";
      fields: FieldSpec[];
    })
  | (Base & {
      type: "list";
      fields: FieldSpec[];
      itemLabel: string;
      /** Field shown as each row's title when collapsed. */
      titleField?: string;
      min?: number;
      max: number;
    });

export type Section = {
  key: SettingKey | CollectionKey;
  kind: "setting" | "collection";
  title: string;
  /** One line for the content hub card. */
  summary: string;
  description: string;
  fields: FieldSpec[];
  /** Collections: field used as the row title in the list. */
  titleField?: string;
  subtitleField?: string;
  imageField?: string;
  /** Collections: an empty new item. */
  blank?: Record<string, unknown>;
  /** Collections: the built-in entries can be copied in when empty. */
  importable?: boolean;
  /** Where to see it on the website. */
  preview?: string;
};

const socialIcons = ["instagram", "facebook", "linkedin", "x", "threads", "whatsapp", "youtube", "website", "email"];
const toOptions = (values: string[]) => values.map((v) => ({ value: v, label: v }));

export const formSourceOptions = [
  { value: "contact", label: "Contact page" },
  { value: "home", label: "Home page form" },
  { value: "proposal", label: "Build your proposal" },
  { value: "callback", label: "Call-back requests" },
  { value: "feedback", label: "Feedback" },
  { value: "website", label: "Website assistant" },
];

export const faqTopicOptions = [
  { value: "services", label: "Services" },
  { value: "ai", label: "AI development and automation" },
  { value: "payments", label: "Payments" },
  { value: "process", label: "Process and timelines" },
  { value: "ownership", label: "Ownership, data and support" },
  { value: "working", label: "Working with us" },
];

const linkHint = "A page on this site like /contact, or a full https:// address.";

const serviceIconOptions = [
  { value: "building", label: "Building (business)" },
  { value: "cart", label: "Cart (shop)" },
  { value: "image", label: "Picture (portfolio)" },
  { value: "calendar", label: "Calendar (booking)" },
  { value: "graduation", label: "Graduation cap (courses)" },
  { value: "home", label: "House (real estate)" },
  { value: "users", label: "People (CRM)" },
  { value: "layers", label: "Layers (ERP)" },
  { value: "badge", label: "ID card (HR)" },
  { value: "receipt", label: "Receipt (billing)" },
  { value: "box", label: "Box (inventory)" },
  { value: "monitor", label: "Screen (portal)" },
  { value: "message", label: "Chat bubble" },
  { value: "workflow", label: "Workflow" },
  { value: "plug", label: "Plug (integration)" },
  { value: "cpu", label: "Chip (AI)" },
  { value: "sparkles", label: "Sparkle (brand)" },
  { value: "video", label: "Video (reels)" },
  { value: "megaphone", label: "Megaphone (ads)" },
  { value: "trending", label: "Growth chart" },
];

const serviceCardFields: FieldSpec[] = [
  { name: "name", label: "Name", type: "text", required: true },
  { name: "icon", label: "Icon", type: "select", options: serviceIconOptions },
  { name: "text", label: "One line", type: "text", wide: true },
  { name: "href", label: "Live demo link", type: "url", wide: true, hint: "Optional. Shows a “Live demo” link on the card." },
];

function categoryFields(opts: { photo?: string; photo2?: string; badge?: boolean; caption?: boolean; maxCards: number }): FieldSpec[] {
  const fields: FieldSpec[] = [
    { name: "label", label: "Small label", type: "text", placeholder: "e.g. 01 · 6 website types" },
    { name: "title", label: "Heading", type: "text", required: true },
    { name: "intro", label: "Short text", type: "textarea", rows: 2, wide: true },
  ];
  if (opts.photo) fields.push({ name: "photo", label: opts.photo, type: "image", wide: true });
  if (opts.photo2) fields.push({ name: "photo_2", label: opts.photo2, type: "image", wide: true });
  if (opts.photo && !opts.photo2) fields.push({ name: "focus", label: "Photo focus", type: "focus" });
  if (opts.badge) fields.push({ name: "badge", label: "Price tag on the photo", type: "text", placeholder: "From ₹7,000" });
  if (opts.caption) fields.push({ name: "caption", label: "Text on the photo", type: "text", wide: true });
  fields.push(
    { name: "button", label: "Button text", type: "text" },
    { name: "href", label: "Button link", type: "url", hint: linkHint },
    { name: "items", label: "Cards", type: "list", itemLabel: "card", titleField: "name", max: opts.maxCards, wide: true, fields: serviceCardFields },
  );
  return fields;
}

export const sections: Section[] = [
  {
    key: "business",
    kind: "setting",
    title: "Business info",
    summary: "Email, phone, WhatsApp, address, hours and social links.",
    description:
      "Shown in the header, footer, hero, contact page, floating buttons and search-engine data. Change it once here and it updates everywhere.",
    preview: "/contact",
    fields: [
      { name: "email", label: "Public email", type: "email", required: true },
      { name: "phone", label: "Phone number", type: "tel", required: true, hint: "As visitors should see it, e.g. +91 87668 03990." },
      {
        name: "whatsapp_number",
        label: "WhatsApp number",
        type: "tel",
        required: true,
        hint: "Digits only with country code, e.g. 918766803990.",
      },
      { name: "whatsapp_message", label: "WhatsApp first message", type: "text", hint: "Pre-filled when a visitor opens WhatsApp." },
      { name: "location", label: "Location", type: "text", required: true, wide: true },
      { name: "hours", label: "Opening hours", type: "text", required: true, wide: true },
      {
        name: "socials",
        label: "Social links",
        type: "list",
        itemLabel: "link",
        titleField: "label",
        max: 12,
        wide: true,
        fields: [
          { name: "label", label: "Label", type: "text", required: true },
          { name: "icon", label: "Icon", type: "select", options: toOptions(socialIcons) },
          { name: "href", label: "Link", type: "url", required: true, hint: "https://… or mailto:…", wide: true },
        ],
      },
    ],
  },
  {
    key: "hero",
    kind: "setting",
    title: "Home slides",
    summary: "The big photo slides at the top of the home page.",
    description: "Each slide has its own photo and message. The first slide loads first, so put your strongest one there.",
    preview: "/",
    fields: [
      { name: "seconds", label: "Seconds per slide", type: "number", min: 3, max: 30 },
      {
        name: "slides",
        label: "Slides",
        type: "list",
        itemLabel: "slide",
        titleField: "title",
        min: 1,
        max: 8,
        wide: true,
        fields: [
          { name: "image", label: "Photo", type: "image", required: true, wide: true, hint: "Wide landscape photos work best (at least 1600 px wide)." },
          { name: "focus_mobile", label: "Focus on phones", type: "focus", hint: "Which part of the photo stays in view on narrow screens." },
          { name: "focus_desktop", label: "Focus on desktops", type: "focus" },
          { name: "label", label: "Small label", type: "text", placeholder: "e.g. AI automation" },
          { name: "title", label: "Heading", type: "text", required: true, wide: true },
          { name: "description", label: "Text", type: "textarea", rows: 3, wide: true },
          { name: "button", label: "Button text", type: "text" },
          { name: "href", label: "Button link", type: "url", hint: linkHint },
        ],
      },
    ],
  },
  {
    key: "home_services",
    kind: "setting",
    title: "Home services",
    summary: "The services section on the home page: categories, cards, photos and partner card.",
    description:
      "Website, software, AI and marketing cards on the home page, the guide with the brand ambassador, and the partner company card. Each card gets a colourful icon automatically.",
    preview: "/#services",
    fields: [
      { name: "kicker", label: "Small label", type: "text", placeholder: "Five ways to move forward" },
      { name: "title", label: "Heading", type: "text", required: true },
      { name: "title_accent", label: "Heading (orange part)", type: "text" },
      { name: "intro", label: "Text under the heading", type: "textarea", rows: 2, wide: true },
      { name: "guide_photo", label: "Guide photo (brand ambassador)", type: "image" },
      { name: "guide_text", label: "Guide message", type: "textarea", rows: 2 },
      { name: "guide_button", label: "Guide button text", type: "text", hint: "Opens WhatsApp with the number from Business info." },
      { name: "website", label: "Website development", type: "group", fields: categoryFields({ photo: "Photo", badge: true, maxCards: 9 }) },
      { name: "software", label: "Software development", type: "group", fields: categoryFields({ photo: "Photo", caption: true, maxCards: 9 }) },
      { name: "ai", label: "AI automation", type: "group", fields: categoryFields({ maxCards: 6 }) },
      {
        name: "marketing",
        label: "Marketing & branding",
        type: "group",
        fields: categoryFields({ photo: "Phone photo 1", photo2: "Phone photo 2", maxCards: 6 }),
      },
      {
        name: "partner",
        label: "Partner company card",
        type: "group",
        fields: [
          { name: "show", label: "Show the partner card", type: "checkbox", wide: true },
          { name: "label", label: "Small label", type: "text" },
          { name: "title", label: "Heading", type: "text" },
          { name: "text", label: "Text", type: "textarea", rows: 3, wide: true },
          { name: "chips", label: "Highlights", type: "list", itemLabel: "highlight", titleField: "label", max: 8, wide: true, fields: [{ name: "label", label: "Highlight", type: "text", required: true, wide: true }] },
          { name: "button", label: "Button text", type: "text" },
          { name: "href", label: "Button link", type: "url", hint: linkHint },
          { name: "note", label: "Small note under the button", type: "text", wide: true },
        ],
      },
    ],
  },
  {
    key: "live_demos",
    kind: "collection",
    title: "Our live work (demo sites)",
    summary: "Project cards in “Our work, live on the web” on the home page and /templates.",
    description: "Add a website, AI product or software you built. Upload a screenshot (wide, 1200 × 750 works best), paste the live link and pick its tab. Use the arrows to change the order.",
    preview: "/templates",
    titleField: "name",
    subtitleField: "group",
    imageField: "image",
    importable: true,
    blank: { name: "", group: "Websites", category: "", description: "", url: "", image: "", image_alt: "", badge: "", highlights: "", login: false },
    fields: [
      { name: "image", label: "Screenshot", type: "image", wide: true, hint: "A picture of the home page. Without one, the card shows a branded panel with the highlights." },
      { name: "name", label: "Project name", type: "text", required: true },
      { name: "group", label: "Tab", type: "select", options: toOptions(["Websites", "AI products", "Business software"]) },
      { name: "category", label: "Type", type: "text", required: true, placeholder: "e.g. News portal" },
      { name: "badge", label: "Small tag", type: "text", placeholder: "e.g. Client website, Demo website" },
      { name: "description", label: "Short description", type: "textarea", rows: 3, max: 300, required: true, wide: true },
      { name: "url", label: "Live link", type: "url", required: true, wide: true },
      { name: "highlights", label: "Highlights", type: "text", wide: true, hint: "Up to three, separated by commas. Example: Live TV, Search, 3 languages" },
      { name: "image_alt", label: "Screenshot description", type: "text", wide: true, hint: "What the screenshot shows, for screen readers and Google." },
      { name: "login", label: "The live link needs a login", type: "checkbox" },
    ],
  },
  {
    key: "gallery",
    kind: "collection",
    title: "Gallery",
    summary: "Pictures on the /gallery page: website, software and social posts.",
    description: "Add your own work only. Upload a picture, give it a short description, and choose the tab it belongs to.",
    preview: "/gallery",
    titleField: "title",
    subtitleField: "kind",
    imageField: "image",
    importable: true,
    blank: { kind: "Website templates", title: "", caption: "", image: "", alt: "", href: "", download: "", login: false },
    fields: [
      { name: "image", label: "Picture", type: "image", required: true, wide: true },
      { name: "title", label: "Title", type: "text", required: true },
      {
        name: "kind",
        label: "Tab",
        type: "select",
        options: toOptions(["Website templates", "Software templates", "Social media templates"]),
      },
      { name: "caption", label: "Caption", type: "text", wide: true },
      { name: "alt", label: "Picture description", type: "text", required: true, wide: true, hint: "What the picture shows, for screen readers and Google." },
      { name: "href", label: "Live link", type: "url", hint: "Optional: opens the live project." },
      { name: "download", label: "Download file", type: "image", hint: "Optional: full-size image visitors can download." },
      { name: "login", label: "The live link needs a login", type: "checkbox" },
    ],
  },
  {
    key: "blog",
    kind: "collection",
    title: "Blog",
    summary: "Articles on the /blog page.",
    description: "Write articles in short sections. Hidden (draft) articles are not shown on the website.",
    preview: "/blog",
    titleField: "title",
    subtitleField: "category",
    imageField: "cover",
    importable: true,
    blank: { slug: "", category: "", title: "", intro: "", cover: "", published_on: null, sections: [{ title: "", body: "" }] },
    fields: [
      { name: "title", label: "Title", type: "text", required: true, wide: true },
      {
        name: "slug",
        label: "Web address",
        type: "text",
        required: true,
        hint: "Lowercase words joined by dashes. The article opens at /blog/this-address.",
      },
      { name: "category", label: "Category", type: "text", required: true },
      { name: "published_on", label: "Date", type: "date" },
      { name: "cover", label: "Cover picture", type: "image" },
      { name: "intro", label: "Introduction", type: "textarea", rows: 3, required: true, wide: true, max: 300 },
      {
        name: "sections",
        label: "Sections",
        type: "list",
        itemLabel: "section",
        titleField: "title",
        min: 1,
        max: 30,
        wide: true,
        fields: [
          { name: "title", label: "Section heading", type: "text", required: true, wide: true },
          { name: "body", label: "Text", type: "textarea", rows: 6, required: true, wide: true, max: 4000 },
        ],
      },
    ],
  },
  {
    key: "faq",
    kind: "collection",
    title: "FAQ",
    summary: "Questions and answers on the /faq page and in search results.",
    description: "Keep answers short and factual: Google and the website assistant read them too.",
    preview: "/faq",
    titleField: "question",
    subtitleField: "topic",
    importable: true,
    blank: { topic: "services", question: "", answer: "", links: [] },
    fields: [
      { name: "question", label: "Question", type: "text", required: true, wide: true },
      { name: "topic", label: "Topic", type: "select", options: faqTopicOptions },
      { name: "answer", label: "Answer", type: "textarea", rows: 5, required: true, wide: true, max: 4000 },
      {
        name: "links",
        label: "Related links",
        type: "list",
        itemLabel: "link",
        titleField: "label",
        max: 6,
        wide: true,
        fields: [
          { name: "label", label: "Label", type: "text", required: true },
          { name: "href", label: "Link", type: "url", required: true, hint: linkHint },
        ],
      },
    ],
  },
  {
    key: "happy_clients",
    kind: "setting",
    title: "Happy clients section",
    summary: "Heading and button of the Happy clients cards on the home page.",
    description:
      "The cards themselves are under Happy clients (client feedback). The section stays hidden until at least one card is shown.",
    preview: "/",
    fields: [
      { name: "kicker", label: "Small label", type: "text", placeholder: "Happy clients" },
      { name: "title", label: "Heading", type: "text", required: true },
      { name: "title_accent", label: "Heading, orange part", type: "text" },
      { name: "button_label", label: "Button text", type: "text", hint: "Leave empty to hide the button." },
      { name: "button_link", label: "Button link", type: "url", placeholder: "/gallery" },
      { name: "max_items", label: "Most cards shown", type: "number", min: 3, max: 12 },
    ],
  },
  {
    key: "testimonials",
    kind: "collection",
    title: "Happy clients (client feedback)",
    summary: "Client cards in the Happy clients section on the home page.",
    description:
      "Only add real feedback the client allowed you to show. Tip: open a feedback under Enquiries & feedback and use \u201cPublish as happy client\u201d to add it in one click. The section stays hidden until there is at least one.",
    preview: "/",
    titleField: "name",
    subtitleField: "company",
    imageField: "photo",
    blank: { quote: "", name: "", role: "", company: "", photo: "", project: "Website", rating: 5, website: "" },
    fields: [
      { name: "quote", label: "Client's words", type: "textarea", rows: 4, required: true, wide: true, max: 1000 },
      { name: "name", label: "Client name", type: "text", required: true },
      { name: "company", label: "Business name", type: "text", hint: "Add the city too if you like, e.g. Rao Sweets, Pune." },
      { name: "project", label: "Project type", type: "text", placeholder: "Website", hint: "Shown as a small tag, e.g. Website, Software, Marketing." },
      { name: "rating", label: "Stars", type: "number", min: 1, max: 5 },
      { name: "website", label: "Client's website", type: "url", placeholder: "https://", hint: "Optional. Shows a \u201cVisit website\u201d link." },
      { name: "role", label: "Client's role", type: "text", placeholder: "Owner" },
      { name: "photo", label: "Photo or logo", type: "image", hint: "Optional. Initials are shown without one." },
    ],
  },
  {
    key: "offers",
    kind: "collection",
    title: "Offers, festivals & events",
    summary: "Offer cards on the home page and the strip at the top of every page.",
    description:
      "Each item shows only between its start and end dates (leave a date empty for no limit), and only while it is switched on. Tick \u201cTop strip\u201d to also show it in the thin bar at the top of every page. Nothing shows while the list is empty.",
    preview: "/",
    titleField: "title",
    subtitleField: "kind",
    imageField: "image",
    blank: {
      kind: "Offer",
      title: "",
      text: "",
      image: "",
      start_date: null,
      end_date: null,
      button_label: "",
      button_link: "",
      banner: false,
      banner_text: "",
    },
    fields: [
      { name: "kind", label: "Type", type: "select", options: toOptions(["Offer", "Festival", "Event"]) },
      { name: "title", label: "Title", type: "text", required: true },
      { name: "text", label: "Short text", type: "textarea", rows: 3, max: 600, wide: true },
      { name: "image", label: "Poster, brochure or picture", type: "image", hint: "The same poster you post on social media works well." },
      { name: "start_date", label: "Show from", type: "date" },
      { name: "end_date", label: "Show until (last day)", type: "date" },
      { name: "button_label", label: "Button text", type: "text", placeholder: "Claim offer" },
      { name: "button_link", label: "Button link", type: "url", hint: "A page of this site, a WhatsApp link or any https:// link." },
      { name: "banner", label: "Also show in the top strip of every page", type: "checkbox" },
      { name: "banner_text", label: "Top strip text", type: "text", hint: "Optional. The title is used when empty." },
    ],
  },
  {
    key: "offers_section",
    kind: "setting",
    title: "Offers section heading",
    summary: "Heading of the Offers & events section on the home page.",
    description: "The offers themselves are under Offers, festivals & events.",
    preview: "/",
    fields: [
      { name: "kicker", label: "Small label", type: "text", placeholder: "Offers & events" },
      { name: "title", label: "Heading", type: "text", required: true },
    ],
  },
  {
    key: "feedback_page",
    kind: "setting",
    title: "Feedback form",
    summary: "Questions, wording and thank-you message of the client feedback form.",
    description:
      "The feedback form at /feedback. Name, email, star rating and the \u201crecommend us\u201d scale are always asked. The thank-you screen shows your social links from Business info.",
    preview: "/feedback",
    fields: [
      { name: "banner_image", label: "Picture above the form", type: "image", wide: true, hint: "Wide picture (about 16:9). Remove it to show no picture." },
      { name: "banner_alt", label: "Picture description (for screen readers and Google)", type: "text", wide: true },
      { name: "kicker", label: "Small label", type: "text" },
      { name: "title", label: "Heading", type: "text", required: true },
      { name: "intro", label: "Intro text", type: "textarea", rows: 2, max: 300, wide: true },
      { name: "box_title", label: "Side box heading", type: "text" },
      { name: "box_text", label: "Side box text", type: "textarea", rows: 2, max: 300, wide: true },
      { name: "rating_label", label: "Star rating question", type: "text", required: true },
      { name: "services_label", label: "Service question", type: "text", required: true },
      {
        name: "services",
        label: "Service choices",
        type: "list",
        itemLabel: "choice",
        titleField: "value",
        min: 1,
        max: 10,
        fields: [{ name: "value", label: "Choice", type: "text", required: true }],
      },
      { name: "liked_label", label: "\u201cLiked most\u201d question", type: "text", required: true },
      { name: "improve_label", label: "\u201cDo better\u201d question", type: "text", required: true },
      { name: "recommend_label", label: "Recommend question", type: "text", required: true },
      { name: "consent_label", label: "Permission tick box text", type: "text", required: true, wide: true },
      { name: "button", label: "Send button", type: "text", required: true },
      { name: "thanks_title", label: "Thank-you heading", type: "text", required: true, hint: "Write {name} where the client's first name should appear." },
      { name: "thanks_text", label: "Thank-you text", type: "textarea", rows: 2, max: 300, wide: true },
      { name: "social_title", label: "Social links heading", type: "text" },
      { name: "social_text", label: "Social links text", type: "text" },
    ],
  },
  {
    key: "reels",
    kind: "collection",
    title: "Reels (short videos)",
    summary: "Short vertical videos for the home page row and the /reels page.",
    description:
      "Upload a vertical video (9:16, up to 100 MB) or paste a YouTube Shorts or Instagram reel link. Visitors can like and share each reel; likes and views are counted for you. Use the arrows to change the order: the first reels marked 'Show on the home page' appear there.",
    preview: "/reels",
    titleField: "caption",
    subtitleField: "category",
    imageField: "cover",
    blank: { video: "", cover: "", caption: "", category: "Client work", button_label: "", button_link: "", home: true },
    importable: true,
    fields: [
      { name: "video", label: "Video", type: "video", required: true, wide: true },
      {
        name: "cover",
        label: "Cover picture (optional)",
        type: "image",
        wide: true,
        hint: "Shown before the video plays. Recommended for Instagram links; YouTube and uploaded videos have one automatically.",
      },
      { name: "caption", label: "Caption", type: "textarea", rows: 2, max: 300, required: true, wide: true },
      { name: "category", label: "Category", type: "select", options: REEL_CATEGORIES.map((c) => ({ value: c, label: c })) },
      { name: "home", label: "Show on the home page", type: "checkbox" },
      { name: "button_label", label: "Button text (optional)", type: "text", placeholder: "Claim offer" },
      { name: "button_link", label: "Button link", type: "url", placeholder: "/contact" },
    ],
  },
  {
    key: "international",
    kind: "setting",
    title: "International visitors (UAE, UK) & Arabic",
    summary: "Country switcher, “Get a quote” instead of prices, and the Arabic version.",
    description:
      "The website picks the visitor's country from their location (India, UAE, UK or other) and they can change it with the switcher at the top. Outside India, prices are replaced by the quote text below and opening hours are shown in the visitor's own time.",
    preview: "/",
    fields: [
      { name: "show_switcher", label: "Show the country & language switcher", type: "checkbox", wide: true },
      { name: "arabic_enabled", label: "Offer the Arabic (العربية) version", type: "checkbox", wide: true },
      { name: "quote_label", label: "Text instead of a price (English)", type: "text", required: true, placeholder: "Get a quote" },
      { name: "quote_label_ar", label: "Text instead of a price (Arabic)", type: "text", required: true, placeholder: "اطلب عرض سعر" },
    ],
  },
  {
    key: "arabic_phrases",
    kind: "collection",
    title: "Arabic translations",
    summary: "Add or correct the Arabic text shown to visitors who choose العربية.",
    description:
      "The website already has Arabic for its main pages. Add a line here to correct a translation or to translate new text: copy the English exactly as it appears on the website, then type the Arabic. Lines saved here replace the built-in ones.",
    preview: "/",
    titleField: "english",
    subtitleField: "arabic",
    blank: { english: "", arabic: "" },
    fields: [
      { name: "english", label: "English text (exactly as on the website)", type: "textarea", rows: 3, max: 4000, required: true, wide: true },
      { name: "arabic", label: "Arabic", type: "textarea", rows: 3, max: 4000, required: true, wide: true },
    ],
  },
  {
    key: "reels_section",
    kind: "setting",
    title: "Reels section & page",
    summary: "Headings of the reels row on the home page and the /reels page.",
    description: "Texts around the reels. The reels themselves are added under 'Reels (short videos)'.",
    preview: "/reels",
    fields: [
      { name: "kicker", label: "Small heading", type: "text" },
      { name: "title", label: "Heading", type: "text", required: true },
      { name: "intro", label: "Intro line", type: "text", wide: true },
      { name: "home_button", label: "Home page link text", type: "text", placeholder: "See all reels" },
      { name: "home_count", label: "Reels on the home page", type: "number", min: 1, max: 12 },
      { name: "page_name", label: "Name at the top of the /reels page", type: "text", required: true },
      { name: "page_bio", label: "Line under the name", type: "text", wide: true },
      {
        name: "follow_label",
        label: "Instagram button text",
        type: "text",
        hint: "Links to the Instagram address in Business info → Social links. Hidden if there is none.",
      },
      { name: "quote_label", label: "Second button text", type: "text" },
      { name: "quote_link", label: "Second button link", type: "url" },
    ],
  },
  {
    key: "forms",
    kind: "setting",
    title: "Enquiry form",
    summary: "Topics, labels and button text of the customer enquiry form.",
    description:
      "Wording and choices of the enquiry form on the contact page, home page and proposal page. Name, email, phone and message are always asked.",
    preview: "/contact",
    fields: [
      { name: "details_heading", label: "Contact details heading", type: "text", placeholder: "Your contact details", hint: "Shown above name, email and phone." },
      { name: "contact_heading", label: "Topics question", type: "text", placeholder: "What can we help with?" },
      { name: "contact_intro", label: "Topics note", type: "text", placeholder: "Pick any that apply" },
      {
        name: "topics",
        label: "Topics visitors can pick",
        type: "list",
        itemLabel: "topic",
        titleField: "label",
        max: 20,
        wide: true,
        fields: [{ name: "label", label: "Topic", type: "text", required: true, wide: true }],
      },
      { name: "message_label", label: "Message box label", type: "text", placeholder: "Your idea, goal or problem" },
      { name: "submit_label", label: "Send button text", type: "text", placeholder: "Send Enquiry" },
      {
        name: "thank_you",
        label: "Thank-you message",
        type: "textarea",
        rows: 2,
        wide: true,
        hint: "Shown after sending. Leave empty for the standard message.",
      },
      { name: "phone_required", label: "Make the phone number required", type: "checkbox", wide: true },
    ],
  },
  {
    key: "notifications",
    kind: "setting",
    title: "Email alerts & customer thank-you",
    summary: "Get an email for every enquiry, and send the customer an automatic thank-you.",
    description:
      "Both are sent by the backend as soon as a form is submitted, from your business mailbox. The alert includes the customer's email and phone.",
    fields: [
      { name: "enabled", label: "Send an email for each new enquiry", type: "checkbox", wide: true },
      {
        name: "recipient",
        label: "Send alerts to",
        type: "email",
        wide: true,
        hint: "Leave empty to use the default address set on the backend (NOTIFY_TO).",
      },
      { name: "forms", label: "Which forms send an alert", type: "checkboxes", options: formSourceOptions, wide: true },
      { name: "auto_reply", label: "Send the customer an automatic thank-you email", type: "checkbox", wide: true },
      {
        name: "auto_reply_forms",
        label: "Which forms send the thank-you",
        type: "checkboxes",
        options: formSourceOptions,
        wide: true,
      },
      { name: "auto_reply_subject", label: "Thank-you email subject", type: "text", wide: true, max: 200 },
      {
        name: "auto_reply_message",
        label: "Thank-you email message",
        type: "textarea",
        wide: true,
        rows: 10,
        max: 4000,
        hint: "Write {name} where the customer's name should appear.",
      },
    ],
  },
];

export function getSection(key: string): Section | undefined {
  return sections.find((s) => s.key === key);
}
