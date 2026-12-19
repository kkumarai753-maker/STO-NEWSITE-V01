"use client";

import Image from "next/image";
import { useState } from "react";
import { ArrowUpRight, Download } from "lucide-react";
import { galleryKinds, type GalleryKind } from "@/data/gallery";
import type { Entry } from "@/lib/content/types";
import { cn } from "@/lib/utils";

type Filter = "All" | GalleryKind;

/** Filterable grid of our website, software and social media templates. */
export function GalleryGrid({ items: galleryItems }: { items: Entry<"gallery">[] }) {
  const [filter, setFilter] = useState<Filter>("All");
  const filters: Filter[] = ["All", ...galleryKinds];
  const items = filter === "All" ? galleryItems : galleryItems.filter((i) => i.kind === filter);
  const count = (f: Filter) => (f === "All" ? galleryItems.length : galleryItems.filter((i) => i.kind === f).length);

  return (
    <div>
      <div role="group" aria-label="Filter the gallery" className="flex flex-wrap gap-2">
        {filters.map((f) => (
          <button
            key={f}
            type="button"
            aria-pressed={filter === f}
            onClick={() => setFilter(f)}
            className={cn(
              "inline-flex min-h-11 items-center gap-2 rounded-full border px-4 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
              filter === f ? "border-primary bg-primary text-white" : "border-[#cfdcf2] bg-white text-text hover:border-primary/50",
            )}
          >
            {f}
            <span className={cn("text-xs tabular-nums", filter === f ? "text-white/80" : "text-text-subtle")}>{count(f)}</span>
          </button>
        ))}
      </div>

      <ul className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3" aria-live="polite">
        {items.map((item) => {
          const square = item.kind === "Social media templates";
          const link = item.download || item.href;
          return (
            <li key={`${item.kind}:${item.id}`} className="group flex flex-col overflow-hidden rounded-2xl border border-[#dbe5f5] bg-white">
              <Frame
                href={link}
                className={cn("relative block overflow-hidden bg-[#eef3fb]", square ? "aspect-square" : "aspect-[16/10]")}
              >
                <Image
                  src={item.image}
                  alt=""
                  fill
                  sizes="(min-width:1024px) 31vw,(min-width:640px) 46vw,92vw"
                  className="object-cover object-top transition-transform duration-700 group-hover:scale-[1.03] motion-reduce:transition-none"
                />
              </Frame>
              <div className="flex flex-1 flex-col p-5">
                <p className="text-xs text-text-muted">{item.caption}</p>
                <h3 className="mt-1.5 text-base font-semibold leading-snug tracking-tight text-text">{item.title}</h3>
                <p className="sr-only">{item.alt}</p>
                <div className="mt-auto pt-4">
                  {item.download ? (
                    <a
                      href={item.download}
                      download
                      className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-primary focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
                    >
                      <Download className="size-4" aria-hidden /> Download post
                      <span className="sr-only">: {item.title}</span>
                    </a>
                  ) : item.href ? (
                    <a
                      href={item.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-primary focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"
                    >
                      {item.login ? "Open the app (sign-in)" : "View live"} <ArrowUpRight className="size-4" aria-hidden />
                      <span className="sr-only">: {item.title} (opens in a new tab)</span>
                    </a>
                  ) : null}
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** The picture links to the project or download when there is one (hidden from screen readers: the text link below says the same). */
function Frame({ href, className, children }: { href: string; className: string; children: React.ReactNode }) {
  if (!href) return <div className={className}>{children}</div>;
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" tabIndex={-1} aria-hidden="true" className={className}>
      {children}
    </a>
  );
}
