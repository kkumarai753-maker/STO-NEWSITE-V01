"use client";

/**
 * Video picker for reels: upload a vertical video straight to Vercel Blob
 * (with progress), or paste a YouTube Shorts / Instagram reel link.
 * Why client: the browser uploads the file itself (too big for the server).
 */
import { useRef, useState } from "react";
import { upload } from "@vercel/blob/client";
import { Film, LoaderCircle, Upload, X } from "lucide-react";
import { reelSource } from "@/lib/reels";

const MAX_MB = 100;

export function VideoField({
  value,
  onChange,
  required,
  label,
}: {
  value: string;
  onChange: (v: string) => void;
  required?: boolean;
  label: string;
}) {
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState("");
  const fileInput = useRef<HTMLInputElement>(null);
  const source = value ? reelSource(value) : null;

  const send = async (file: File) => {
    setError("");
    if (file.size > MAX_MB * 1024 * 1024) return setError(`The video is larger than ${MAX_MB} MB. Please shorten or compress it.`);
    if (!/^video\/(mp4|webm|quicktime)$/.test(file.type)) return setError("Upload an MP4, WebM or MOV video.");
    setProgress(0);
    try {
      const safe = file.name.toLowerCase().replace(/[^a-z0-9.]+/g, "-").replace(/^-+|-+$/g, "") || "reel.mp4";
      const blob = await upload(`reels/${safe}`, file, {
        access: "public",
        handleUploadUrl: "/admin/api/reels-upload",
        contentType: file.type,
        multipart: file.size > 20 * 1024 * 1024,
        onUploadProgress: ({ percentage }) => setProgress(Math.round(percentage)),
      });
      onChange(blob.url);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed. Please try again.");
    } finally {
      setProgress(null);
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-start gap-4">
        <div className="relative grid aspect-[9/16] w-28 shrink-0 place-items-center overflow-hidden rounded-xl border border-line bg-surface-2">
          {source?.kind === "file" ? (
            <video src={`${source.src}#t=0.5`} muted playsInline preload="metadata" className="size-full object-cover" />
          ) : source?.kind === "youtube" ? (
            // eslint-disable-next-line @next/next/no-img-element -- admin preview of a YouTube thumbnail
            <img src={source.thumb} alt="" className="size-full object-cover" />
          ) : (
            <Film className="size-6 text-subtle" aria-hidden />
          )}
          {progress !== null ? (
            <span className="absolute inset-0 grid place-items-center bg-black/55 text-sm font-semibold text-white">
              {progress}%
            </span>
          ) : null}
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-2.5">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={progress !== null}
              onClick={() => fileInput.current?.click()}
              className="inline-flex h-9 items-center gap-2 rounded-full border border-line-strong bg-surface px-3.5 text-sm font-medium text-text hover:bg-surface-2 disabled:opacity-60"
            >
              {progress !== null ? <LoaderCircle className="size-4 animate-spin" aria-hidden /> : <Upload className="size-4" aria-hidden />}
              {progress !== null ? "Uploading…" : "Upload video"}
            </button>
            {value ? (
              <button
                type="button"
                onClick={() => onChange("")}
                className="inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-sm text-text-muted hover:bg-surface-2 hover:text-text"
              >
                <X className="size-4" aria-hidden /> Remove
              </button>
            ) : null}
          </div>
          <input
            ref={fileInput}
            type="file"
            accept="video/mp4,video/webm,video/quicktime"
            className="sr-only"
            tabIndex={-1}
            aria-hidden
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = "";
              if (file) void send(file);
            }}
          />
          <input
            type="url"
            value={value}
            required={required}
            aria-label={`${label}: link`}
            placeholder="…or paste a YouTube Shorts / Instagram reel link"
            onChange={(e) => onChange(e.target.value.trim())}
            className="field-control"
          />
          <p className="text-[0.8125rem] text-subtle">
            Vertical (9:16) MP4 works best, up to {MAX_MB} MB.
            {value && source?.kind === "unknown" ? (
              <span className="text-danger"> This link can&apos;t be played: use an uploaded video, YouTube or Instagram.</span>
            ) : null}
          </p>
          {error ? (
            <p role="alert" className="text-[0.8125rem] font-medium text-danger">
              {error}
            </p>
          ) : null}
        </div>
      </div>
    </div>
  );
}
