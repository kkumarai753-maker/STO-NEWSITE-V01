import type { HeroSettings } from "@/lib/content/types";

/**
 * Built-in home hero slides: five team + AI photos, each with its own message.
 * The admin panel (Website content → Home slides) can replace them; these stay
 * as the fallback. Focus values are CSS object-position for phones and desktops.
 */
export const builtInHero: HeroSettings = {
  seconds: 7,
  slides: [
    {
      image: "/banners/ai-collaboration-1.webp",
      focus_mobile: "64% 22%",
      focus_desktop: "70% center",
      label: "People + technology",
      title: "Your vision. Human expertise. AI possibilities.",
      description:
        "Your ideas deserve the right technology. We bring people, software and AI together to help your business move forward.",
      button: "Explore our services",
      href: "/services",
    },
    {
      image: "/banners/ai-collaboration-2.webp",
      focus_mobile: "78% 30%",
      focus_desktop: "72% center",
      label: "Software services",
      title: "Software that works the way you do.",
      description:
        "From customer portals to business dashboards, we build software around your team, your workflow and your goals.",
      button: "Explore software solutions",
      href: "/services/software-development",
    },
    {
      image: "/banners/ai-collaboration-3.webp",
      focus_mobile: "62% 30%",
      focus_desktop: "68% center",
      label: "AI automation",
      title: "Less repetition. More possibility.",
      description:
        "Automate routine enquiries, follow-ups and everyday tasks, so your team can focus on work that needs a human touch.",
      button: "Discover AI automation",
      href: "/services/ai-automation",
    },
    {
      image: "/banners/ai-collaboration-4.webp",
      focus_mobile: "74% 40%",
      focus_desktop: "72% center",
      label: "Customer conversations",
      title: "Be there when customers reach out.",
      description:
        "Help customers find answers and take the next step with AI chat assistants that hand over to your team when needed.",
      button: "Explore AI assistants",
      href: "/services/ai-automation",
    },
    {
      image: "/banners/ai-collaboration-5.webp",
      focus_mobile: "60% 62%",
      focus_desktop: "70% 65%",
      label: "Working together",
      title: "AI supports. People lead. Businesses grow.",
      description:
        "Combine human judgement with AI assistance to organise information, support decisions and build better customer experiences.",
      button: "Let's build together",
      href: "/build-your-proposal",
    },
  ],
};
