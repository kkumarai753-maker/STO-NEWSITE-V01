"use client";

/**
 * Thin offer bar at the very top of every page, inside the fixed header.
 * Why client: it can be closed, and it tells the page its height
 * (--offer-strip-h) so the fixed header never covers the content.
 */
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { X } from "lucide-react";

export function OfferStrip({ tag, text, href, label }: { tag: string; text: string; href: string; label: string }) {
  const [closed, setClosed] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = document.documentElement;
    const el = ref.current;
    if (closed || !el) {
      root.style.removeProperty("--offer-strip-h");
      return;
    }
    const update = () => root.style.setProperty("--offer-strip-h", `${el.offsetHeight}px`);
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => {
      observer.disconnect();
      root.style.removeProperty("--offer-strip-h");
    };
  }, [closed]);

  if (closed) return null;
  const external = /^https?:/.test(href);

  return (
    <div ref={ref} className="relative bg-[#F08A24] text-[#0B1533]">
      <div className="container-page flex min-h-10 flex-wrap items-center justify-center gap-x-3 gap-y-1 py-2 pr-10 text-center text-sm">
        <span className="rounded-full bg-[#0B1533] px-2.5 py-0.5 text-[0.6875rem] font-bold tracking-[0.08em] text-white uppercase">
          {tag}
        </span>
        <span className="font-medium">{text}</span>
        {href ? (
          external ? (
            <a href={href} target="_blank" rel="noopener noreferrer" className="font-bold underline underline-offset-2">
              {label}
            </a>
          ) : (
            <Link href={href} className="font-bold underline underline-offset-2">
              {label}
            </Link>
          )
        ) : null}
      </div>
      <button
        type="button"
        onClick={() => setClosed(true)}
        aria-label="Close offer"
        className="absolute top-1/2 right-2 grid size-9 -translate-y-1/2 place-items-center rounded-full hover:bg-black/10"
      >
        <X className="size-4" aria-hidden />
      </button>
    </div>
  );
}
