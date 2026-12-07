/**
 * Sister businesses we link to from the site. These are not Sunrise Tech
 * Origin services, so they live outside `serviceCategories` and never get an
 * internal /services page, form option or sitemap entry: they open the
 * partner's own website in a new tab.
 */
export const growthPartner = {
  id: "sunrise-origin-growth-partners",
  name: "Sunrise Origin Growth Partners",
  href: "https://sunrise-origin-website.vercel.app/",
  short: "Grow your franchise. Faster, wider, together.",
  description:
    "Our franchise growth partner: they find serious investors, close franchise deals and launch new outlets for food, retail and service brands across India.",
  highlights: ["Franchise Sales", "Lead Generation", "Investor Screening", "Launch Support"],
} as const;
