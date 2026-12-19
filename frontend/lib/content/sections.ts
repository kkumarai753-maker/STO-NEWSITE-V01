/**
 * What each editable part of the website looks like in the admin panel: its
 * fields (rendered by components/admin/content/content-form.tsx), titles and
 * help text. Safe on server and client. Field names match lib/content/types.ts.
 */
import type { CollectionKey, SettingKey } from "./types";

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
  | (Base & { type: "focus" })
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
    key: "testimonials",
    kind: "collection",
    title: "Testimonials",
    summary: "Client quotes on the home page.",
    description: "Only add real quotes you have the client's permission to publish. The section stays hidden until there is at least one.",
    preview: "/",
    titleField: "name",
    subtitleField: "company",
    imageField: "photo",
    blank: { quote: "", name: "", role: "", company: "", photo: "" },
    fields: [
      { name: "quote", label: "Quote", type: "textarea", rows: 4, required: true, wide: true, max: 1000 },
      { name: "name", label: "Name", type: "text", required: true },
      { name: "role", label: "Role", type: "text" },
      { name: "company", label: "Company", type: "text" },
      { name: "photo", label: "Photo", type: "image", hint: "Optional. Initials are shown without one." },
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
