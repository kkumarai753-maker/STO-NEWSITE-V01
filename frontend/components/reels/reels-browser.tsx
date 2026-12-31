"use client";

/**
 * Reels as a sideways row (home page) or an Instagram-style grid (/reels),
 * opening the full-screen player. Keeps likes in this browser and counts views.
 * Why client: the player, like state and counts loaded after the page.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Heart, Play } from "lucide-react";
import { getReelStats, likeReel, viewReel, type ReelStats } from "@/app/actions/reels";
import type { Entry } from "@/lib/content/types";
import { shortCount } from "@/lib/reels";
import { cn } from "@/lib/utils";
import { ReelPlayer } from "./reel-player";
import { ReelThumb } from "./reel-thumb";

const LIKED_KEY = "sto-reel-likes";

function readLiked(): Set<string> {
  try {
    return new Set(JSON.parse(localStorage.getItem(LIKED_KEY) ?? "[]") as string[]);
  } catch {
    return new Set();
  }
}

export function ReelsBrowser({
  reels,
  layout,
  openId,
}: {
  reels: Entry<"reels">[];
  layout: "row" | "grid";
  /** Open this reel straight away (shared link /reels?r=<id>). */
  openId?: string;
}) {
  const initial = openId ? reels.findIndex((r) => r.id === openId) : -1;
  const [open, setOpen] = useState<number | null>(initial >= 0 ? initial : null);
  const [stats, setStats] = useState<ReelStats>({});
  const [liked, setLiked] = useState<Set<string>>(() => new Set());
  const seen = useRef(new Set<string>());
  const row = useRef<HTMLUListElement>(null);

  useEffect(() => {
    let alive = true;
    void getReelStats().then((s) => alive && setStats(s));
    const stored = readLiked();
    if (stored.size) queueMicrotask(() => alive && setLiked(stored));
    return () => {
      alive = false;
    };
  }, []);

  // Count a view the first time each reel is opened on this page.
  const current = open === null ? null : reels[open];
  useEffect(() => {
    if (!current || seen.current.has(current.id)) return;
    seen.current.add(current.id);
    void viewReel(current.id);
  }, [current]);

  const toggleLike = useCallback((id: string) => {
    setLiked((prev) => {
      const next = new Set(prev);
      const now = !next.has(id);
      if (now) next.add(id);
      else next.delete(id);
      try {
        localStorage.setItem(LIKED_KEY, JSON.stringify([...next]));
      } catch {
        /* private mode: likes just aren't remembered */
      }
      setStats((s) => ({ ...s, [id]: { likes: Math.max(0, (s[id]?.likes ?? 0) + (now ? 1 : -1)), views: s[id]?.views ?? 0 } }));
      void likeReel(id, now).then((r) => {
        if (r) setStats((s) => ({ ...s, [id]: { likes: r.likes, views: s[id]?.views ?? 0 } }));
      });
      return next;
    });
  }, []);

  const scrollRow = (dir: 1 | -1) => row.current?.scrollBy({ left: dir * row.current.clientWidth * 0.8, behavior: "smooth" });

  const card = (reel: Entry<"reels">, i: number) => {
    const s = stats[reel.id];
    return (
      <button
        type="button"
        onClick={() => setOpen(i)}
        aria-label={`Play reel: ${reel.caption}`}
        className={cn(
          "group relative block aspect-[9/16] w-full overflow-hidden bg-[#0B1533] text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F08A24]",
          layout === "row" ? "rounded-[22px] shadow-[0_14px_34px_rgba(11,21,51,.16)]" : "rounded-[14px]",
        )}
      >
        <ReelThumb reel={reel} sizes={layout === "row" ? "240px" : "(min-width: 1024px) 360px, 33vw"} />
        {layout === "row" ? (
          <>
            <span className="absolute top-3 left-3 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-[#0B1533]">
              {reel.category}
            </span>
            <span className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 to-transparent px-3.5 pt-12 pb-3.5 text-white">
              <span className="line-clamp-2 text-[13px] leading-snug font-semibold">{reel.caption}</span>
              {s ? (
                <span className="mt-1.5 flex items-center gap-3 text-xs opacity-90">
                  <span className="inline-flex items-center gap-1">
                    <Heart className="size-3.5 fill-current" aria-hidden /> {shortCount(s.likes)}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Play className="size-3.5 fill-current" aria-hidden /> {shortCount(s.views)}
                  </span>
                </span>
              ) : null}
            </span>
          </>
        ) : (
          <span className="pointer-events-none absolute bottom-2.5 left-3 inline-flex items-center gap-1 text-[13px] font-semibold text-white drop-shadow">
            <Play className="size-3.5 fill-current" aria-hidden /> {shortCount(s?.views ?? 0)}
          </span>
        )}
      </button>
    );
  };

  return (
    <>
      {layout === "row" ? (
        <div className="relative">
          <ul
            data-ltr-track ref={row}
            className="-mx-5 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-4 [scrollbar-width:none] sm:-mx-0 sm:px-0 [&::-webkit-scrollbar]:hidden"
          >
            {reels.map((reel, i) => (
              <li key={reel.id} className="w-[min(62vw,236px)] shrink-0 snap-start">
                {card(reel, i)}
              </li>
            ))}
          </ul>
          {reels.length > 4 ? (
            <div data-slider-controls className="mt-2 hidden justify-end gap-2 sm:flex">
              <button type="button" onClick={() => scrollRow(-1)} aria-label="Scroll reels left" className="grid size-11 place-items-center rounded-full border border-[#CBD7EC] bg-white text-[#0B1533] hover:border-[#0B1533]">
                <ChevronLeft className="size-5" aria-hidden />
              </button>
              <button type="button" onClick={() => scrollRow(1)} aria-label="Scroll reels right" className="grid size-11 place-items-center rounded-full bg-[#0B1533] text-white hover:bg-[#1B2A55]">
                <ChevronRight className="size-5" aria-hidden />
              </button>
            </div>
          ) : null}
        </div>
      ) : (
        <ul className="grid grid-cols-2 gap-1.5 sm:grid-cols-3 sm:gap-2.5">
          {reels.map((reel, i) => (
            <li key={reel.id}>{card(reel, i)}</li>
          ))}
        </ul>
      )}
      {open !== null && reels[open] ? (
        <ReelPlayer
          reels={reels}
          index={open}
          onIndex={setOpen}
          onClose={() => setOpen(null)}
          stats={stats}
          liked={liked}
          onLike={toggleLike}
        />
      ) : null}
    </>
  );
}
