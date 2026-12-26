"use client";

/**
 * Full-screen reels player: swipe up/down (or arrow keys / buttons) between
 * reels, like, share to WhatsApp, copy a link that opens the same reel.
 * Why client: playback, gestures, likes kept in this browser.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ChevronDown, ChevronUp, Heart, Link2, Play, Send, Volume2, VolumeX, X } from "lucide-react";
import { BrandIcon } from "@/components/ui/brand-icon";
import type { Entry } from "@/lib/content/types";
import { reelSource, shortCount } from "@/lib/reels";
import { cn } from "@/lib/utils";
import type { ReelStats } from "@/app/actions/reels";

export function ReelPlayer({
  reels,
  index,
  onIndex,
  onClose,
  stats,
  liked,
  onLike,
}: {
  reels: Entry<"reels">[];
  index: number;
  onIndex: (i: number) => void;
  onClose: () => void;
  stats: ReelStats;
  liked: Set<string>;
  onLike: (id: string) => void;
}) {
  const reel = reels[index];
  const source = reelSource(reel.video);
  const closeButton = useRef<HTMLButtonElement>(null);
  const touchY = useRef<number | null>(null);
  const [copied, setCopied] = useState(false);
  const videoEl = useRef<HTMLVideoElement>(null);
  const [muted, setMuted] = useState(false);
  const [paused, setPaused] = useState(false);
  const [shownId, setShownId] = useState(reel.id);
  if (shownId !== reel.id) {
    setShownId(reel.id);
    setPaused(false);
  }

  // Play with sound; if the browser blocks that (no tap yet), play muted instead.
  useEffect(() => {
    const v = videoEl.current;
    if (!v) return;
    v.muted = muted;
    v.play().catch(() => {
      v.muted = true;
      setMuted(true);
      void v.play().catch(() => setPaused(true));
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- restart only when the reel changes
  }, [reel.id]);

  const togglePlay = () => {
    const v = videoEl.current;
    if (!v) return;
    if (v.paused) void v.play().then(() => setPaused(false)).catch(() => {});
    else {
      v.pause();
      setPaused(true);
    }
  };
  const toggleMute = () => {
    const v = videoEl.current;
    if (!v) return;
    v.muted = !v.muted;
    setMuted(v.muted);
  };

  const go = useCallback(
    (step: number) => {
      const next = index + step;
      if (next >= 0 && next < reels.length) onIndex(next);
    },
    [index, reels.length, onIndex],
  );

  useEffect(() => {
    closeButton.current?.focus();
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowDown" || e.key === "ArrowRight") go(1);
      else if (e.key === "ArrowUp" || e.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go, onClose]);

  const shareUrl = () => `${window.location.origin}/reels?r=${encodeURIComponent(reel.id)}`;
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl());
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* clipboard blocked: nothing to do */
    }
  };
  const share = async () => {
    if (navigator.share) {
      await navigator.share({ title: reel.caption, url: shareUrl() }).catch(() => {});
    } else void copy();
  };
  const whatsapp = () =>
    window.open(`https://wa.me/?text=${encodeURIComponent(`${reel.caption} ${shareUrl()}`)}`, "_blank", "noopener,noreferrer");

  const isLiked = liked.has(reel.id);
  const likes = stats[reel.id]?.likes ?? 0;
  const side = "flex flex-col items-center gap-1 text-xs font-semibold text-white";
  const sideIcon = "grid size-12 place-items-center rounded-full bg-white/15 backdrop-blur-sm transition-colors hover:bg-white/25";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Reel ${index + 1} of ${reels.length}: ${reel.caption}`}
      className="fixed inset-0 z-[200] flex items-center justify-center bg-[#05070F]/95"
      onTouchStart={(e) => (touchY.current = e.touches[0]?.clientY ?? null)}
      onTouchEnd={(e) => {
        const start = touchY.current;
        const end = e.changedTouches[0]?.clientY;
        touchY.current = null;
        if (start == null || end == null || Math.abs(end - start) < 60) return;
        go(end < start ? 1 : -1);
      }}
    >
      <div className="relative h-[100dvh] w-full max-w-[calc(100dvh*9/16)] overflow-hidden bg-black sm:h-[min(92dvh,880px)] sm:rounded-[28px]">
        <div className="absolute inset-x-3 top-3 z-20 flex gap-1" aria-hidden>
          {reels.map((r, i) => (
            <span key={r.id} className={cn("h-[3px] flex-1 rounded-full", i <= index ? "bg-white" : "bg-white/35")} />
          ))}
        </div>
        <div className="absolute inset-x-4 top-6 z-20 flex items-center justify-between text-sm font-semibold text-white">
          <span>
            {index + 1} / {reels.length}
          </span>
          <button
            ref={closeButton}
            type="button"
            onClick={onClose}
            aria-label="Close reels"
            className="grid size-10 place-items-center rounded-full bg-black/30 hover:bg-black/50"
          >
            <X className="size-5" aria-hidden />
          </button>
        </div>

        {source.kind === "file" ? (
          <>
            <video
              key={reel.id}
              ref={videoEl}
              src={source.src}
              poster={reel.cover || undefined}
              loop
              playsInline
              preload="auto"
              onClick={togglePlay}
              className="absolute inset-0 size-full cursor-pointer object-contain"
            />
            {paused ? (
              <button
                type="button"
                onClick={togglePlay}
                aria-label="Play"
                className="absolute inset-0 z-[5] grid place-items-center"
              >
                <span className="grid size-16 place-items-center rounded-full bg-black/40 text-white backdrop-blur-sm">
                  <Play className="ml-1 size-7 fill-current" aria-hidden />
                </span>
              </button>
            ) : null}
          </>
        ) : source.kind === "youtube" || source.kind === "instagram" ? (
          <iframe
            key={reel.id}
            src={source.embed}
            title={reel.caption}
            allow="autoplay; encrypted-media; picture-in-picture; web-share"
            allowFullScreen
            className="absolute inset-0 size-full border-0"
          />
        ) : (
          <p className="absolute inset-0 grid place-items-center p-8 text-center text-white/80">This video can&apos;t be played.</p>
        )}

        <div className="absolute right-3 bottom-40 z-20 flex flex-col gap-4">
          {source.kind === "file" ? (
            <button type="button" onClick={toggleMute} className={side} aria-pressed={!muted}>
              <span className={sideIcon}>
                {muted ? <VolumeX className="size-5" aria-hidden /> : <Volume2 className="size-5" aria-hidden />}
              </span>
              {muted ? "Sound off" : "Sound on"}
            </button>
          ) : null}
          <button type="button" onClick={() => onLike(reel.id)} aria-pressed={isLiked} className={side}>
            <span className={sideIcon}>
              <Heart className={cn("size-6", isLiked && "fill-[#F43F5E] text-[#F43F5E]")} aria-hidden />
            </span>
            <span aria-label={`${likes} likes`}>{shortCount(likes)}</span>
          </button>
          <button type="button" onClick={share} className={side}>
            <span className={sideIcon}>
              <Send className="size-5" aria-hidden />
            </span>
            Share
          </button>
          <button type="button" onClick={whatsapp} className={side}>
            <span className={sideIcon}>
              <BrandIcon slug="whatsapp" className="size-5" />
            </span>
            WhatsApp
          </button>
          <button type="button" onClick={copy} className={side}>
            <span className={sideIcon}>
              <Link2 className="size-5" aria-hidden />
            </span>
            <span aria-live="polite">{copied ? "Copied!" : "Copy link"}</span>
          </button>
        </div>

        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 bg-gradient-to-t from-black/85 via-black/40 to-transparent px-4 pt-16 pb-6 text-white">
          <p className="text-xs font-semibold tracking-[0.12em] text-[#F5A25A] uppercase">{reel.category}</p>
          <p className="mt-1.5 pr-16 text-[15px] leading-snug font-semibold">{reel.caption}</p>
          {reel.button_label && reel.button_link ? (
            <Link
              href={reel.button_link}
              onClick={onClose}
              className="pointer-events-auto mt-3 inline-flex h-10 items-center rounded-full bg-[#F08A24] px-4 text-sm font-semibold text-[#0B1533] hover:bg-[#F59A3E]"
            >
              {reel.button_label} →
            </Link>
          ) : null}
        </div>
      </div>

      <div className="absolute top-1/2 right-6 hidden -translate-y-1/2 flex-col gap-3 lg:flex">
        <button
          type="button"
          onClick={() => go(-1)}
          disabled={index === 0}
          aria-label="Previous reel"
          className="grid size-12 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20 disabled:opacity-30"
        >
          <ChevronUp className="size-6" aria-hidden />
        </button>
        <button
          type="button"
          onClick={() => go(1)}
          disabled={index === reels.length - 1}
          aria-label="Next reel"
          className="grid size-12 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20 disabled:opacity-30"
        >
          <ChevronDown className="size-6" aria-hidden />
        </button>
      </div>
    </div>
  );
}
