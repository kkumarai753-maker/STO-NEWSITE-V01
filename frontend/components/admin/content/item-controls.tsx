"use client";

/**
 * Row controls in a content list: move up/down, show/hide, delete (asks first),
 * and the "copy built-in content" button. Why client: pending states and the
 * delete confirmation.
 */
import { useActionState, useState } from "react";
import { ArrowDown, ArrowUp, Download, Eye, EyeOff, LoaderCircle, Trash2 } from "lucide-react";
import {
  deleteItem,
  moveItem,
  setItemPublished,
  type ContentActionState,
} from "@/app/admin/(panel)/content/actions";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const IDLE: ContentActionState = { ok: true };
const iconButton =
  "grid size-9 place-items-center rounded-lg text-text-muted transition-colors hover:bg-tint/6 hover:text-text disabled:pointer-events-none disabled:opacity-30";

export function ItemControls({
  section,
  id,
  published,
  first,
  last,
}: {
  section: string;
  id: string;
  published: boolean;
  first: boolean;
  last: boolean;
}) {
  const [moveState, moveAction, moving] = useActionState(moveItem, IDLE);
  const [pubState, pubAction, toggling] = useActionState(setItemPublished, IDLE);
  const [delState, delAction, deleting] = useActionState(deleteItem, IDLE);
  const [confirming, setConfirming] = useState(false);
  const error = [moveState, pubState, delState].find((s) => !s.ok)?.message;
  const busy = moving || toggling || deleting;

  return (
    <div className="flex flex-col items-end gap-1">
      <div className="flex items-center gap-0.5">
        {busy ? <LoaderCircle className="mr-1 size-4 animate-spin text-text-muted" aria-label="Working" /> : null}
        <form action={moveAction} className="flex">
          <input type="hidden" name="section" value={section} />
          <input type="hidden" name="id" value={id} />
          <button type="submit" name="direction" value="up" disabled={first || busy} aria-label="Move up" title="Move up" className={iconButton}>
            <ArrowUp className="size-4" aria-hidden />
          </button>
          <button type="submit" name="direction" value="down" disabled={last || busy} aria-label="Move down" title="Move down" className={iconButton}>
            <ArrowDown className="size-4" aria-hidden />
          </button>
        </form>
        <form action={pubAction}>
          <input type="hidden" name="section" value={section} />
          <input type="hidden" name="id" value={id} />
          <input type="hidden" name="published" value={String(!published)} />
          <button
            type="submit"
            disabled={busy}
            aria-label={published ? "Hide from the website" : "Show on the website"}
            title={published ? "Hide from the website" : "Show on the website"}
            className={cn(iconButton, !published && "text-amber-700")}
          >
            {published ? <Eye className="size-4" aria-hidden /> : <EyeOff className="size-4" aria-hidden />}
          </button>
        </form>
        {confirming ? (
          <form action={delAction} className="flex items-center gap-1 text-xs">
            <input type="hidden" name="section" value={section} />
            <input type="hidden" name="id" value={id} />
            <button type="submit" disabled={deleting} className="rounded-full bg-red-600 px-2.5 py-1 font-medium text-white hover:bg-red-700">
              {deleting ? "Deleting…" : "Delete"}
            </button>
            <button type="button" onClick={() => setConfirming(false)} className="px-1.5 py-1 text-text-muted hover:text-text">
              Cancel
            </button>
          </form>
        ) : (
          <button type="button" onClick={() => setConfirming(true)} aria-label="Delete" title="Delete" className={cn(iconButton, "hover:text-danger")}>
            <Trash2 className="size-4" aria-hidden />
          </button>
        )}
      </div>
      {error ? (
        <p role="alert" className="text-xs text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export function ImportButton({
  section,
  action,
}: {
  section: string;
  action: (prev: ContentActionState, data: FormData) => Promise<ContentActionState>;
}) {
  const [state, formAction, pending] = useActionState(action, IDLE);
  return (
    <form action={formAction} className="flex flex-col items-center gap-2">
      <input type="hidden" name="section" value={section} />
      <Button type="submit" disabled={pending}>
        {pending ? <LoaderCircle className="size-4 animate-spin" aria-hidden /> : <Download className="size-4" aria-hidden />}
        Copy built-in content here
      </Button>
      {state.message && state !== IDLE ? (
        <p role={state.ok ? "status" : "alert"} className={cn("text-sm", state.ok ? "text-success" : "text-danger")}>
          {state.message}
        </p>
      ) : null}
    </form>
  );
}
