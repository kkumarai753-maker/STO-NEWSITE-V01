"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { Pause, Play } from "lucide-react";

/**
 * Background photos for the home hero: the five team + AI photos cross-fade
 * every 7 seconds behind the fixed text. No zoom or blur, so each photo stays
 * at its native sharpness. Stops while the tab is hidden, on hover or focus of
 * the controls, and for reduced motion (first photo only).
 */
const photos = [
  {
    src: "/banners/ai-collaboration-1.webp",
    label: "Developer working with an AI assistant",
    mobile: "object-[64%_22%]",
    desktop: "lg:object-[70%_center]",
  },
  {
    src: "/banners/ai-collaboration-2.webp",
    label: "Analyst reviewing dashboards with AI",
    mobile: "object-[78%_30%]",
    desktop: "lg:object-[72%_center]",
  },
  {
    src: "/banners/ai-collaboration-3.webp",
    label: "Automating a workflow with AI",
    mobile: "object-[62%_30%]",
    desktop: "lg:object-[68%_center]",
  },
  {
    src: "/banners/ai-collaboration-4.webp",
    label: "Customer support with an AI chat assistant",
    mobile: "object-[74%_40%]",
    desktop: "lg:object-[72%_center]",
  },
  {
    src: "/banners/ai-collaboration-5.webp",
    label: "Team and AI working together",
    mobile: "object-[60%_62%]",
    desktop: "lg:object-[70%_65%]",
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
      () => setActive((i) => (i + 1) % photos.length),
      7000,
    );
    return () => window.clearTimeout(timer);
  }, [stopped, active]);

  return (
    <>
      <div
        className="absolute inset-x-0 top-0 -z-10 h-[23rem] overflow-hidden sm:h-[32rem] lg:inset-0 lg:h-auto"
        aria-hidden
      >
        {photos.map((photo, index) => (
          <Image
            key={photo.src}
            src={photo.src}
            alt=""
            fill
            preload={index === 0}
            loading={index === 0 ? undefined : "lazy"}
            quality={90}
            sizes="100vw"
            className={`object-cover transition-opacity duration-[1400ms] ease-out motion-reduce:transition-none ${photo.mobile} ${photo.desktop} ${index === active ? "opacity-100" : "opacity-0"}`}
          />
        ))}
        <div className="home-hero-shade absolute inset-0" />
      </div>

      <div
        className="absolute bottom-6 left-1/2 z-10 flex -translate-x-1/2 items-center gap-1 rounded-full bg-[#0b1533]/55 px-2 py-1 backdrop-blur-sm lg:bottom-9"
        role="group"
        aria-label="Hero photos"
        onMouseEnter={() => setHeld(true)}
        onMouseLeave={() => setHeld(false)}
        onFocusCapture={() => setHeld(true)}
        onBlurCapture={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget)) setHeld(false);
        }}
      >
        {photos.map((photo, index) => (
          <button
            key={photo.src}
            type="button"
            onClick={() => setActive(index)}
            aria-label={`Show photo ${index + 1} of ${photos.length}: ${photo.label}`}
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
            aria-label={paused ? "Play hero photos" : "Pause hero photos"}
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
