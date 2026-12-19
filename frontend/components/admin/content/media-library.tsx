"use client";

/**
 * Media library: drag-and-drop upload, and a grid where each picture's
 * description can be edited, its address copied, or the picture deleted
 * (with a warning when the website still uses it).
 * Why client: drag and drop, previews and per-picture actions.
 */
import { useActionState, useRef, useState } from "react";
import { Check, Copy, ImagePlus, LoaderCircle, Trash2 } from "lucide-react";
import {
  deleteMedia,
  updateMediaAlt,
  uploadMedia,
  type ContentActionState,
} from "@/app/admin/(panel)/content/actions";
import { Alert } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import type { MediaAsset } from "@/lib/server/admin-api";
import { cn } from "@/lib/utils";
import { ACCEPT } from "./image-field";

const IDLE: ContentActionState = { ok: true };

export function MediaUploader() {
  const [state, action, pending] = useActionState(uploadMedia, IDLE);
  const [names, setNames] = useState<string[]>([]);
  const [over, setOver] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const form = useRef<HTMLFormElement>(null);
  // Clear the chosen files after a successful upload.
  const [handled, setHandled] = useState(state);
  if (state !== handled) {
    setHandled(state);
    if (state.ok) setNames([]);
  }

  return (
    <form ref={form} action={action} className="flex flex-col gap-4">
      <label
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          if (input.current && e.dataTransfer.files.length) {
            input.current.files = e.dataTransfer.files;
            setNames(Array.from(e.dataTransfer.files, (f) => f.name));
          }
        }}
        className={cn(
          "flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed px-6 py-10 text-center transition-colors",
          over ? "border-brand bg-brand/5" : "border-line-strong hover:border-text/30",
        )}
      >
        <ImagePlus className="size-7 text-text-muted" aria-hidden />
        <span className="font-medium text-text">Drop pictures here, or click to choose</span>
        <span className="text-sm text-text-muted">Up to 12 at a time · 4 MB each</span>
        <input
          ref={input}
          type="file"
          name="file"
          accept={ACCEPT}
          multiple
          className="sr-only"
          onChange={(e) => setNames(Array.from(e.target.files ?? [], (f) => f.name))}
        />
      </label>
      {names.length ? (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="flex flex-1 flex-col gap-2">
            <label htmlFor="media-alt" className="text-sm font-medium text-text">
              Picture description <span className="font-normal text-text-muted">(optional)</span>
            </label>
            <input id="media-alt" name="alt" maxLength={300} className="field-control" placeholder="What the picture shows" />
            <p className="text-xs text-subtle">{names.join(", ")}</p>
          </div>
          <Button type="submit" disabled={pending}>
            {pending ? <LoaderCircle className="size-4 animate-spin" aria-hidden /> : <ImagePlus className="size-4" aria-hidden />}
            Upload {names.length > 1 ? `${names.length} pictures` : ""}
          </Button>
        </div>
      ) : null}
      {state !== IDLE && state.message ? <Alert tone={state.ok ? "success" : "error"}>{state.message}</Alert> : null}
    </form>
  );
}

export function MediaGrid({ items }: { items: MediaAsset[] }) {
  return (
    <ul className="grid gap-4 p-5 sm:grid-cols-2 sm:p-6 lg:grid-cols-3 xl:grid-cols-4">
      {items.map((item) => (
        <MediaCard key={item.id} item={item} />
      ))}
    </ul>
  );
}

function MediaCard({ item }: { item: MediaAsset }) {
  const [altState, altAction, savingAlt] = useActionState(updateMediaAlt, IDLE);
  const [delState, delAction, deleting] = useActionState(deleteMedia, IDLE);
  const [confirming, setConfirming] = useState(false);
  const [copied, setCopied] = useState(false);
  const inUse = !delState.ok && delState.message?.includes("still used");

  return (
    <li className="flex flex-col overflow-hidden rounded-2xl border border-line bg-surface">
      <a href={item.url} target="_blank" rel="noreferrer" className="block aspect-4/3 bg-surface-2">
        {/* eslint-disable-next-line @next/next/no-img-element -- admin thumbnail */}
        <img src={item.url} alt={item.alt || item.filename} loading="lazy" className="size-full object-cover" />
      </a>
      <div className="flex flex-1 flex-col gap-3 p-3">
        <p className="truncate text-xs text-text-muted" title={item.filename}>
          {item.filename} · {Math.max(1, Math.round(item.size / 1024))} KB
        </p>
        <form action={altAction} className="flex gap-2">
          <input type="hidden" name="id" value={item.id} />
          <label htmlFor={`alt-${item.id}`} className="sr-only">
            Description of {item.filename}
          </label>
          <input
            id={`alt-${item.id}`}
            name="alt"
            defaultValue={item.alt}
            maxLength={300}
            placeholder="Description"
            className="field-control h-9 min-w-0 flex-1 py-1 text-sm"
          />
          <button type="submit" disabled={savingAlt} className="rounded-lg px-2 text-sm text-brand hover:bg-tint/6" aria-label="Save description">
            {savingAlt ? <LoaderCircle className="size-4 animate-spin" aria-hidden /> : altState.message === "Saved." ? <Check className="size-4" aria-hidden /> : "Save"}
          </button>
        </form>
        <div className="mt-auto flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={async () => {
              await navigator.clipboard.writeText(item.url);
              setCopied(true);
              setTimeout(() => setCopied(false), 1500);
            }}
            className="inline-flex items-center gap-1.5 text-xs text-text-muted hover:text-text"
          >
            {copied ? <Check className="size-3.5" aria-hidden /> : <Copy className="size-3.5" aria-hidden />}
            {copied ? "Copied" : "Copy address"}
          </button>
          {confirming ? (
            <form action={delAction} className="flex items-center gap-1 text-xs">
              <input type="hidden" name="id" value={item.id} />
              {inUse ? <input type="hidden" name="force" value="true" /> : null}
              <button type="submit" disabled={deleting} className="rounded-full bg-red-600 px-2.5 py-1 font-medium text-white hover:bg-red-700">
                {deleting ? "Deleting…" : inUse ? "Delete anyway" : "Delete"}
              </button>
              <button type="button" onClick={() => setConfirming(false)} className="px-1 text-text-muted hover:text-text">
                Cancel
              </button>
            </form>
          ) : (
            <button type="button" onClick={() => setConfirming(true)} className="inline-flex items-center gap-1 text-xs text-text-muted hover:text-danger">
              <Trash2 className="size-3.5" aria-hidden /> Delete
            </button>
          )}
        </div>
        {!altState.ok || !delState.ok ? (
          <p role="alert" className="text-xs text-danger">
            {(!altState.ok && altState.message) || (!delState.ok && delState.message)}
          </p>
        ) : null}
      </div>
    </li>
  );
}
