"use client";

/**
 * Picture picker for content fields: preview, choose from the media library,
 * upload a new picture (picked straight away), or clear.
 * Why client: the picker panel and the upload in place.
 */
import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, ImagePlus, Images, LoaderCircle, X } from "lucide-react";
import { uploadMedia } from "@/app/admin/(panel)/content/actions";
import type { MediaAsset } from "@/lib/server/admin-api";
import { cn } from "@/lib/utils";

export const ACCEPT = "image/png,image/jpeg,image/webp,image/avif,image/gif";

export function ImageField({
  value,
  onChange,
  media,
  required,
  label,
}: {
  value: string;
  onChange: (v: string) => void;
  media: MediaAsset[];
  required?: boolean;
  label: string;
}) {
  const [browsing, setBrowsing] = useState(false);
  const [error, setError] = useState("");
  const [uploading, startUpload] = useTransition();
  const fileInput = useRef<HTMLInputElement>(null);
  const router = useRouter();

  const upload = (file: File) => {
    setError("");
    startUpload(async () => {
      const data = new FormData();
      data.set("file", file);
      const res = await uploadMedia({ ok: true }, data);
      if (res.ok && res.id) {
        onChange(`/media/${res.id}`);
        setBrowsing(false);
        router.refresh();
      } else setError(res.message ?? "Upload failed.");
    });
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="relative flex flex-wrap items-center gap-4">
        <div className="relative grid h-24 w-36 shrink-0 place-items-center overflow-hidden rounded-xl border border-line bg-surface-2">
          {value ? (
            // eslint-disable-next-line @next/next/no-img-element -- admin preview of a site path
            <img src={value} alt="" className="size-full object-cover" />
          ) : (
            <Images className="size-6 text-subtle" aria-hidden />
          )}
          {uploading ? (
            <span className="absolute inset-0 grid place-items-center bg-bg/70">
              <LoaderCircle className="size-5 animate-spin" aria-label="Uploading" />
            </span>
          ) : null}
        </div>
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => setBrowsing((b) => !b)} className={pill} aria-expanded={browsing}>
              <Images className="size-4" aria-hidden /> Choose from library
            </button>
            <button type="button" onClick={() => fileInput.current?.click()} className={pill} disabled={uploading}>
              <ImagePlus className="size-4" aria-hidden /> Upload new
            </button>
            {value && !required ? (
              <button type="button" onClick={() => onChange("")} className={cn(pill, "hover:text-danger")}>
                <X className="size-4" aria-hidden /> Remove
              </button>
            ) : null}
          </div>
          <p className="max-w-xs truncate text-xs text-subtle" title={value}>
            {value || (required ? "Required: choose a picture." : "No picture.")}
          </p>
        </div>
        <input
          ref={fileInput}
          type="file"
          accept={ACCEPT}
          aria-label={`Upload ${label}`}
          className="sr-only"
          tabIndex={-1}
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) upload(file);
            e.target.value = "";
          }}
        />
        {/* Lets the browser block saving without a required picture. */}
        {required ? (
          <input
            tabIndex={-1}
            aria-hidden
            required
            value={value}
            onChange={() => {}}
            className="pointer-events-none absolute size-0 opacity-0"
          />
        ) : null}
      </div>
      {error ? (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      ) : null}
      {browsing ? (
        <div className="rounded-2xl border border-line bg-surface-2 p-3">
          {media.length ? (
            <ul className="grid max-h-80 grid-cols-3 gap-2 overflow-y-auto sm:grid-cols-5 lg:grid-cols-6">
              {media.map((m) => {
                const on = value === m.url;
                return (
                  <li key={m.id}>
                    <button
                      type="button"
                      onClick={() => {
                        onChange(m.url);
                        setBrowsing(false);
                      }}
                      aria-pressed={on}
                      title={m.alt || m.filename}
                      className={cn(
                        "relative block aspect-4/3 w-full overflow-hidden rounded-lg border-2 transition-colors",
                        on ? "border-brand" : "border-transparent hover:border-line-strong",
                      )}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element -- admin thumbnail */}
                      <img src={m.url} alt={m.alt || m.filename} loading="lazy" className="size-full object-cover" />
                      {on ? (
                        <span className="absolute top-1 right-1 grid size-5 place-items-center rounded-full bg-brand text-white">
                          <Check className="size-3" aria-hidden />
                        </span>
                      ) : null}
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="p-4 text-center text-sm text-text-muted">The media library is empty. Use “Upload new”.</p>
          )}
        </div>
      ) : null}
    </div>
  );
}

const pill =
  "inline-flex items-center gap-1.5 rounded-full border border-line-strong bg-surface px-3.5 py-1.5 text-sm text-text transition-colors hover:border-text/40 disabled:opacity-50";
