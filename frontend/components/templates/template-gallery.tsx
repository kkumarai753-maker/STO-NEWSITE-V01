"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight, Bot, LayoutDashboard, Lock, Monitor } from "lucide-react";
import { WORK_GROUPS as workGroups, type Entry, type WorkGroup } from "@/lib/content/types";
import { SunMark } from "@/components/brand/logo";

const groupIcon = { Websites: Monitor, "AI products": Bot, "Business software": LayoutDashboard } as const;

type LiveDemo = Entry<"live_demos">;

function host(url: string) {
  try {
    return new URL(url).host;
  } catch {
    return "sunrisetechorigin.com";
  }
}

function chips(highlights: string) {
  return highlights.split(",").map((item) => item.trim()).filter(Boolean).slice(0, 3);
}

/** One project, drawn as a small browser window around a real screenshot. */
function WorkCard({ demo, label }: { demo: LiveDemo; label: string }) {
  const Icon = groupIcon[demo.group] ?? Monitor;
  const locked = Boolean(demo.login);
  const highlights = chips(demo.highlights);
  return (
    <div data-tilt="" data-demo-card role="group" aria-roledescription="slide" aria-label={label} className="tilt-3d website-demo-card group relative flex flex-col overflow-hidden rounded-2xl border border-[#bdd4ff] bg-white">
      <div className="flex items-center gap-2 border-b border-[#dbe7fb] bg-[#f3f7fe] px-3 py-2" aria-hidden>
        <span className="flex gap-1"><span className="size-2 rounded-full bg-[#ff6b5f]" /><span className="size-2 rounded-full bg-[#ffbd2e]" /><span className="size-2 rounded-full bg-[#28c940]" /></span>
        <span className="flex min-w-0 flex-1 items-center gap-1.5 truncate rounded-md bg-white px-2 py-0.5 text-[11px] text-text-subtle">
          {locked ? <Lock className="size-3 shrink-0" /> : null}
          <span className="truncate">{host(demo.url)}</span>
        </span>
        <span className="inline-flex items-center gap-1 rounded-full bg-[#e6f6ec] px-2 py-0.5 text-[10px] font-semibold text-[#17733d]"><span className="size-1.5 rounded-full bg-[#22a559]" />Live</span>
      </div>
      <a href={demo.url} target="_blank" rel="noopener noreferrer" tabIndex={-1} aria-hidden="true" className="relative block aspect-[16/10] shrink-0 overflow-hidden bg-[#092442]">
        {demo.image ? (
          <Image src={demo.image} alt="" fill sizes="(min-width:1024px) 32vw,(min-width:640px) 46vw,84vw" className="object-cover object-top transition-transform duration-700 group-hover:scale-[1.04] motion-reduce:transition-none" />
        ) : (
          <span className="growth-partner-media absolute inset-0 flex flex-col items-center justify-center gap-3 px-6 text-center">
            <SunMark className="h-10" />
            <span className="text-base font-semibold text-white">{demo.name}</span>
            <span className="flex flex-wrap justify-center gap-1.5">
              {highlights.map((item) => <span key={item} className="rounded-full border border-white/25 bg-white/10 px-2.5 py-1 text-[11px] text-[#e4eeff]">{item}</span>)}
            </span>
          </span>
        )}
      </a>
      <div className="flex flex-1 flex-col p-5">
        <p className="flex flex-wrap items-center gap-2 text-xs text-text-muted">
          <Icon className="size-3.5 shrink-0 text-primary" aria-hidden />{demo.category}
          {demo.badge ? <span className="rounded-full border border-[#f2c99a] bg-[#fff6ea] px-2 py-0.5 text-[10px] font-semibold text-[#8a4300]">{demo.badge}</span> : null}
        </p>
        <h3 className="mt-2 text-lg font-semibold leading-snug tracking-tight text-text">{demo.name}</h3>
        <p className="mt-2 flex-1 text-sm leading-relaxed text-text-muted">{demo.description}</p>
        {demo.image && highlights.length ? (
          <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Highlights">
            {highlights.map((item) => <li key={item} className="rounded-full bg-[#eaf3ff] px-2.5 py-1 text-[11px] text-[#1f4f8f]">{item}</li>)}
          </ul>
        ) : null}
        <a href={demo.url} target="_blank" rel="noopener noreferrer" aria-label={`Open ${demo.name} (opens in a new tab)`} className="mt-4 inline-flex min-h-11 items-center justify-between gap-3 rounded-xl border border-primary/30 px-4 text-sm font-semibold text-primary transition-colors hover:bg-primary hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary">
          {locked ? "Open the app (sign-in)" : "View live"} <ArrowUpRight className="size-4" aria-hidden />
        </a>
      </div>
    </div>
  );
}

export function TemplateGallery({ demos, standalone = false }: { demos: LiveDemo[]; standalone?: boolean }) {
  const [filter, setFilter] = useState<"All" | WorkGroup>("All");
  const [edges, setEdges] = useState({ start: true, end: false });
  const track = useRef<HTMLDivElement>(null);
  const visible = filter === "All" ? demos : demos.filter((demo) => demo.group === filter);
  const count = (group: WorkGroup) => demos.filter((demo) => demo.group === group).length;

  useEffect(() => {
    const element = track.current;
    if (!element || standalone) return;
    element.scrollLeft = 0;
    const update = () => setEdges({
      start: element.scrollLeft <= 4,
      end: element.scrollLeft + element.clientWidth >= element.scrollWidth - 4,
    });
    update();
    element.addEventListener("scroll", update, { passive: true });
    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => {
      element.removeEventListener("scroll", update);
      observer.disconnect();
    };
  }, [filter, standalone]);

  function move(direction: number) {
    const element = track.current;
    if (!element) return;
    const cards = element.querySelectorAll<HTMLElement>("[data-demo-card]");
    const step = cards[1] ? cards[1].offsetLeft - cards[0].offsetLeft : element.clientWidth;
    element.scrollBy({ left: step * direction, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  }

  const Heading = standalone ? "h1" : "h2";

  return (
    <section id="templates" aria-labelledby="templates-title" className="home-tech-demos py-12 sm:py-16">
      <div className="container-page">
        <div className="flex items-end justify-between gap-5">
          <div>
            <p className="preview-kicker">Built by us. Live right now.</p>
            <Heading id="templates-title" className="mt-3 text-heading-2 text-text">
              Our work, <span className="text-[#bc5714]">live on the web</span>
            </Heading>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-text-muted">
              Websites, AI products and business software we have designed and built. Open any of them and try it.
            </p>
          </div>
          {!standalone ? (
            <div className="flex shrink-0 gap-2 pb-1">
              <button type="button" aria-label="Previous projects" aria-controls="website-demo-slider" disabled={edges.start} onClick={() => move(-1)} className="grid size-11 place-items-center rounded-full border border-line-strong bg-white text-text hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-35 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"><ArrowLeft className="size-4" aria-hidden /></button>
              <button type="button" aria-label="Next projects" aria-controls="website-demo-slider" disabled={edges.end} onClick={() => move(1)} className="grid size-11 place-items-center rounded-full border border-line-strong bg-white text-text hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-35 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary"><ArrowRight className="size-4" aria-hidden /></button>
            </div>
          ) : null}
        </div>

        <dl className="work-stats mt-6 grid grid-cols-3 gap-3">
          {workGroups.map((group) => {
            const Icon = groupIcon[group];
            return (
              <div key={group} className="rounded-2xl border border-[#cfe0fb] bg-white/80 p-3 sm:p-4">
                <dt className="flex items-center gap-1.5 text-[11px] text-text-muted sm:text-xs"><Icon className="size-3.5 shrink-0 text-primary" aria-hidden />{group}</dt>
                <dd className="mt-1 text-2xl font-semibold tracking-tight text-text sm:text-3xl">{count(group)}<span className="ml-1 text-xs font-medium text-[#17733d]">live</span></dd>
              </div>
            );
          })}
        </dl>

        <div className="demo-category-filters mt-6" role="group" aria-label="Filter projects">
          {(["All", ...workGroups] as const).map((group) => (
            <button key={group} type="button" onClick={() => setFilter(group)} aria-pressed={filter === group} className={`min-h-11 shrink-0 whitespace-nowrap rounded-full border px-4 text-xs font-medium transition-colors ${filter === group ? "border-primary bg-primary text-white" : "border-line-strong bg-white text-text-muted hover:border-primary"}`}>
              {group} <span className="opacity-70">({group === "All" ? demos.length : count(group)})</span>
            </button>
          ))}
        </div>
        <p role="status" aria-live="polite" className="mt-4 text-xs text-text-subtle">
          {visible.length} {visible.length === 1 ? "project" : "projects"}{filter !== "All" ? ` in ${filter}` : ""}
          {!standalone ? <span className="hidden sm:inline"> · swipe or use the arrows</span> : null}
        </p>

        <div
          data-ltr-track ref={track}
          id="website-demo-slider"
          role="region"
          aria-label={standalone ? "Live projects" : "Live projects — swipe or use the arrow buttons"}
          tabIndex={standalone ? undefined : 0}
          data-reveal={standalone ? undefined : "3d"}
          className={standalone ? "work-grid mt-4" : "website-demo-slider mt-4"}
          onKeyDown={standalone ? undefined : (event) => {
            if (event.key === "ArrowRight" || event.key === "ArrowLeft") { event.preventDefault(); move(event.key === "ArrowRight" ? 1 : -1); }
          }}
        >
          {visible.map((demo, index) => (
            <WorkCard key={demo.id} demo={demo} label={`${index + 1} of ${visible.length}: ${demo.name}`} />
          ))}
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <p className="max-w-2xl text-[11px] leading-relaxed text-text-subtle">
            Screenshots of the live sites. Software screens show invented sample data, never client data. Everything opens in a new tab.
          </p>
          {!standalone ? <Link href="/templates" className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-primary">See all our work <ArrowUpRight className="size-4" aria-hidden /></Link> : null}
        </div>
      </div>
    </section>
  );
}
