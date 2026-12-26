import { serviceCategories } from "@/data/service-categories";
import { growthPartner } from "@/data/partner-sites";
export type NavItem = {
  label: string;
  href: string;
  /** id of the on-page section used for the active indicator */
  section?: string;
  /** Other paths that should mark this item as current (e.g. sub-pages). */
  match?: string[];
  /** Another website: opens in a new tab. */
  external?: boolean;
};

/** Primary desktop navigation: six links, short enough to never wrap. */
export const mainNav: NavItem[] = [
  { label: "Home", href: "/" },
  {
    label: "Services",
    href: "/services",
    match: ["/web-technology", "/digital-growth"],
  },
  { label: "About", href: "/about", match: ["/why-us"] },
  { label: "Our Work", href: "/templates", match: ["/templates"] },
  { label: "How We Work", href: "/how-we-work" },
  { label: "Contact", href: "/contact" },
];

/** Full navigation list for the mobile menu. */
export const mobileNav: NavItem[] = [
  { label: "Home", href: "/" },
  { label: "Services", href: "/services" },
  ...serviceCategories.map((c) => ({
    label: c.name,
    href: `/services/${c.id}`,
  })),
  { label: "About Us", href: "/about" },
  { label: "Blog & Insights", href: "/blog" },
  { label: "Why Us", href: "/why-us" },
  { label: "How We Work", href: "/how-we-work" },
  { label: "FAQs", href: "/faq" },
  { label: "Contact Us", href: "/contact" },
  { label: "Careers", href: "/careers" },
];

export const primaryCta: NavItem = {
  label: "Free Consultation",
  href: "/build-your-proposal",
};

export const footerNav: { title: string; items: NavItem[] }[] = [
  {
    title: "Solutions",
    items: [
      ...serviceCategories.map((c) => ({
        label: c.name,
        href: `/services/${c.id}`,
      })),
      { label: "Build Your Proposal", href: "/build-your-proposal" },
      { label: growthPartner.name, href: growthPartner.href, external: true },
      { label: "All Services", href: "/services" },
      { label: "Our Work", href: "/templates" },
      { label: "Gallery", href: "/gallery" },
      { label: "Reels", href: "/reels" },
      { label: "Free Consultation", href: "/build-your-proposal" },
    ],
  },
  {
    title: "Company",
    items: [
      { label: "About Us", href: "/about" },
      { label: "Why Choose Us", href: "/why-us" },
      { label: "How We Work", href: "/how-we-work" },
      { label: "Help & FAQs", href: "/faq" },
      { label: "Client Feedback", href: "/feedback" },
    ],
  },
  {
    title: "Contact & Policies",
    items: [
      { label: "Contact Us", href: "/contact" },
      { label: "Free Consultation", href: "/build-your-proposal" },
      { label: "Terms & Conditions", href: "/terms" },
      { label: "Privacy Policy", href: "/privacy" },
      { label: "Cookie Policy", href: "/cookies" },
      { label: "Careers", href: "/careers" },
    ],
  },
];

export const legalNav: NavItem[] = [
  { label: "Privacy Policy", href: "/privacy" },
  { label: "Terms & Conditions", href: "/terms" },
  { label: "Cookie Policy", href: "/cookies" },
  { label: "Feedback", href: "/feedback" },
];
