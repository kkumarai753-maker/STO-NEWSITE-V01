"use client";

/**
 * A reel's still picture: the cover chosen in the admin, else the YouTube
 * thumbnail, else the first frame of the uploaded video. On a computer an
 * uploaded video plays silently while the pointer is over it.
 */
import { useRef, useState } from "react";
import Image from "next/image";
import { Play } from "lucide-react";
import { BrandIcon } from "@/components/ui/brand-icon";
import type { ReelDoc } from "@/lib/content/types";
import { reelSource } from "@/lib/reels";

export function ReelThumb({ reel, sizes, hoverPlay = true }: { reel: ReelDoc; sizes: string; hoverPlay?: boolean }) {
  const source = reelSource(reel.video);
  const video = useRef<HTMLVideoElement>(null);
  const [previewing, setPreviewing] = useState(false);

  const start = () => {
    if (!hoverPlay || !video.current || !window.matchMedia("(hover: hover)").matches) return;
    void video.current.play().then(() => setPreviewing(true)).catch(() => {});
  };
  const stop = () => {
    if (!video.current) return;
    video.current.pause();
    setPreviewing(false);
    video.current.currentTime = 0.5;
  };

  return (
    <div className="absolute inset-0" onPointerEnter={start} onPointerLeave={stop}>
      {source.kind === "file" ? (
        <video
          ref={video}
          src={`${source.src}#t=0.5`}
          muted
          loop
          playsInline
          preload="metadata"
          aria-hidden
          tabIndex={-1}
          className="absolute inset-0 size-full object-cover"
        />
      ) : null}
      {reel.cover ? (
        <Image
          src={reel.cover}
          alt=""
          fill
          sizes={sizes}
          className={`object-cover transition-opacity duration-300 ${previewing ? "opacity-0" : ""}`}
        />
      ) : source.kind === "youtube" ? (
        <Image src={source.thumb} alt="" fill sizes={sizes} className="scale-[1.35] object-cover" />
      ) : source.kind !== "file" ? (
        <div className="absolute inset-0 grid place-items-center bg-[linear-gradient(160deg,#DB2777,#7C3AED_55%,#F08A24)]">
          <BrandIcon slug="instagram" className="size-10 text-white/90" />
        </div>
      ) : null}
      <span className="pointer-events-none absolute inset-0 grid place-items-center">
        <span
          className={`grid size-14 place-items-center rounded-full bg-white/25 text-white backdrop-blur-sm transition-[transform,opacity] group-hover:scale-110 ${previewing ? "opacity-0" : ""}`}
        >
          <Play className="ml-0.5 size-6 fill-current" aria-hidden />
        </span>
      </span>
    </div>
  );
}
