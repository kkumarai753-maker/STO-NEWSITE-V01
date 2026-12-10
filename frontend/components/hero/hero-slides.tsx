"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, Pause, Play } from "lucide-react";

/**
 * Home hero slides: five team + AI photos, each with its own message, cross-
 * fading every 7 seconds. All five texts sit in one grid cell, so the block
 * keeps the height of the longest and nothing below it jumps. Only the active
 * slide's heading is the page h1. No zoom or blur on the photos, so they stay
 * sharp. Stops on hover/focus, in hidden tabs, and for reduced motion.
 */
const slides = [
  {
    src: "/banners/ai-collaboration-1.webp",
    image: "object-[64%_22%] lg:object-[70%_center]",
    label: "People + technology",
    title: "Your vision. Human expertise. AI possibilities.",
    description:
      "Your ideas deserve the right technology. We bring people, software and AI together to help your business move forward.",
    button: "Explore our services",
    href: "/services",
  },
  {
    src: "/banners/ai-collaboration-2.webp",
    image: "object-[78%_30%] lg:object-[72%_center]",
    label: "Software services",
    title: "Software that works the way you do.",
    description:
      "From customer portals to business dashboards, we build software around your team, your workflow and your goals.",
    button: "Explore software solutions",
    href: "/services/software-development",
  },
  {
    src: "/banners/ai-collaboration-3.webp",
    image: "object-[62%_30%] lg:object-[68%_center]",
    label: "AI automation",
    title: "Less repetition. More possibility.",
    description:
      "Automate routine enquiries, follow-ups and everyday tasks, so your team can focus on work that needs a human touch.",
    button: "Discover AI automation",
    href: "/services/ai-automation",
  },
  {
    src: "/banners/ai-collaboration-4.webp",
    image: "object-[74%_40%] lg:object-[72%_center]",
    label: "Customer conversations",
    title: "Be there when customers reach out.",
    description:
      "Help customers find answers and take the next step with AI chat assistants that hand over to your team when needed.",
    button: "Explore AI assistants",
    href: "/services/ai-automation",
  },
  {
    src: "/banners/ai-collaboration-5.webp",
    image: "object-[60%_62%] lg:object-[70%_65%]",
    label: "Working together",
    title: "AI supports. People lead. Businesses grow.",
    description:
      "Combine human judgement with AI assistance to organise information, support decisions and build better customer experiences.",
    button: "Let's build together",
    href: "/build-your-proposal",
  },
];

export function HeroSlides() {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reduced, setReduced] = useState(true);
  const [hidden, setHidden] = useState(false);
  const [held, setHeld] = useState(false);
  const stopped = paused || reduced || hidden || held;

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(media.matches);
    const visibility = () => setHidden(document.hidden);
    update();
    visibility();
    media.addEventListener("change", update);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      media.removeEventListener("change", update);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, []);

  useEffect(() => {
    if (stopped) return;
    const timer = window.setTimeout(
      () => setActive((i) => (i + 1) % slides.length),
      7000,
    );
    return () => window.clearTimeout(timer);
  }, [stopped, active]);

  const hold = {
    onMouseEnter: () => setHeld(true),
    onMouseLeave: () => setHeld(false),
    onFocusCapture: () => setHeld(true),
    onBlurCapture: (e: React.FocusEvent<HTMLElement>) => {
      if (!e.currentTarget.contains(e.relatedTarget)) setHeld(false);
    },
  };

  return (
    <>
      <div
        className="absolute inset-x-0 top-0 -z-10 h-[23rem] overflow-hidden sm:h-[32rem] lg:inset-0 lg:h-auto"
        aria-hidden
      >
        {slides.map((slide, index) => (
          <Image
            key={slide.src}
            src={slide.src}
            alt=""
            fill
            preload={index === 0}
            loading={index === 0 ? undefined : "lazy"}
            quality={90}
            sizes="100vw"
            className={`object-cover transition-opacity duration-[1400ms] ease-out motion-reduce:transition-none ${slide.image} ${index === active ? "opacity-100" : "opacity-0"}`}
          />
        ))}
        <div className="home-hero-shade absolute inset-0" />
      </div>

      <div
        className="grid max-w-[40rem]"
        aria-roledescription="carousel"
        aria-label="Sunrise Tech Origin highlights"
        {...hold}
      >
        {slides.map((slide, index) => {
          const on = index === active;
          const Heading = on ? "h1" : "p";
          return (
            <div
              key={slide.label}
              role="group"
              aria-roledescription="slide"
              aria-label={`${index + 1} of ${slides.length}: ${slide.label}`}
              aria-hidden={!on || undefined}
              aria-live={on && stopped ? "polite" : undefined}
              className={`[grid-area:1/1] transition-[opacity,translate,visibility] duration-700 ease-out motion-reduce:transition-none ${on ? "visible translate-y-0 opacity-100" : "invisible translate-y-2 opacity-0"}`}
            >
              <p className="text-xs font-semibold tracking-[0.16em] text-[#ffb15c] uppercase sm:text-[13px]">
                {slide.label}
              </p>
              <Heading
                id={on ? "hero-title" : undefined}
                className="mt-4 text-[clamp(2.05rem,1.1rem+4.2vw,4.15rem)] leading-[1.04] font-semibold tracking-[-0.045em] [text-wrap:balance] lg:mt-5"
              >
                {slide.title}
              </Heading>
              <p className="mt-5 max-w-[34rem] text-[15px] leading-relaxed text-[#c9d3ea] sm:text-lg lg:mt-6 lg:text-base">
                {slide.description}
              </p>
              <div className="mt-8 grid gap-3 sm:flex sm:flex-wrap lg:mt-9">
                <Link
                  href={slide.href}
                  className="inline-flex min-h-13 items-center justify-center gap-3 rounded-full bg-[#f08a24] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#d9761a] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
                >
                  {slide.button} <ArrowRight className="size-4" aria-hidden />
                </Link>
                <Link
                  href="/templates"
                  className="inline-flex min-h-13 items-center justify-center rounded-full border border-white/35 px-6 text-sm font-semibold text-white transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
                >
                  See our work
                </Link>
              </div>
            </div>
          );
        })}
      </div>

      <div
        className="absolute bottom-6 left-1/2 z-10 flex -translate-x-1/2 items-center gap-1 rounded-full bg-[#0b1533]/55 px-2 py-1 backdrop-blur-sm lg:bottom-9"
        role="group"
        aria-label="Choose a hero slide"
        {...hold}
      >
        {slides.map((slide, index) => (
          <button
            key={slide.src}
            type="button"
            onClick={() => setActive(index)}
            aria-label={`Show slide ${index + 1} of ${slides.length}: ${slide.label}`}
            aria-pressed={index === active}
            className="grid h-8 min-w-6 place-items-center rounded-full focus-visible:outline-2 focus-visible:outline-white"
          >
            <span
              className={`block h-1.5 rounded-full transition-all duration-500 ${index === active ? "w-5 bg-[#ffb15c]" : "w-1.5 bg-white/55"}`}
            />
          </button>
        ))}
        {!reduced ? (
          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            aria-label={paused ? "Play hero slideshow" : "Pause hero slideshow"}
            className="grid size-8 place-items-center rounded-full text-white/80 hover:text-white focus-visible:outline-2 focus-visible:outline-white"
          >
            {paused ? (
              <Play className="size-3.5" aria-hidden />
            ) : (
              <Pause className="size-3.5" aria-hidden />
            )}
          </button>
        ) : null}
      </div>
    </>
  );
}
