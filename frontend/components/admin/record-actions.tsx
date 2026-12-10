"use client";

/**
 * Per-record controls on the admin records page: change the status (saves as
 * soon as a new one is picked) and delete (asks first).
 * Why client: instant save on change and the confirmation step.
 */
import { useActionState, useRef, useState } from "react";
import { LoaderCircle, Trash2 } from "lucide-react";
import { deleteRecord, setRecordStatus, type RecordActionState } from "@/app/admin/(panel)/records/actions";
import { statusLabels } from "@/lib/admin";
import type { ContactStatus } from "@/lib/server/admin-api";
import { cn } from "@/lib/utils";

const STATUSES = Object.keys(statusLabels) as ContactStatus[];
const IDLE: RecordActionState = { ok: true };

const tone: Record<ContactStatus, string> = {
  new: "border-sky-300 bg-sky-50 text-sky-800",
  contacted: "border-amber-300 bg-amber-50 text-amber-900",
  closed: "border-emerald-300 bg-emerald-50 text-emerald-800",
  spam: "border-line-strong bg-surface-2 text-text-muted",
};

export function RecordActions({ id, status, name }: { id: number; status: ContactStatus; name: string }) {
  const [statusState, statusAction, saving] = useActionState(setRecordStatus, IDLE);
  const [deleteState, deleteAction, deleting] = useActionState(deleteRecord, IDLE);
  const [confirming, setConfirming] = useState(false);
  const statusForm = useRef<HTMLFormElement>(null);
  const error = (!statusState.ok && statusState.message) || (!deleteState.ok && deleteState.message);

  return (
    <div className="flex flex-col items-start gap-2">
      <form ref={statusForm} action={statusAction} className="flex items-center gap-1.5">
        <input type="hidden" name="id" value={id} />
        <label className="sr-only" htmlFor={`status-${id}`}>
          Status for {name}
        </label>
        <select
          id={`status-${id}`}
          name="status"
          defaultValue={status}
          key={status}
          disabled={saving}
          onChange={() => statusForm.current?.requestSubmit()}
          className={cn("h-8 rounded-full border px-2.5 text-xs font-medium", tone[status])}
        >
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {statusLabels[s]}
            </option>
          ))}
        </select>
        {saving ? <LoaderCircle aria-label="Saving" className="size-3.5 animate-spin text-text-muted" /> : null}
      </form>

      {confirming ? (
        <form action={deleteAction} className="flex items-center gap-1.5 text-xs">
          <input type="hidden" name="id" value={id} />
          <button type="submit" disabled={deleting} className="rounded-full bg-red-600 px-2.5 py-1 font-medium text-white hover:bg-red-700">
            {deleting ? "Deleting…" : "Delete for good"}
          </button>
          <button type="button" onClick={() => setConfirming(false)} className="px-1.5 py-1 text-text-muted hover:text-text">
            Cancel
          </button>
        </form>
      ) : (
        <button
          type="button"
          onClick={() => setConfirming(true)}
          className="inline-flex items-center gap-1 text-xs text-text-muted hover:text-red-700"
          aria-label={`Delete record from ${name}`}
        >
          <Trash2 aria-hidden className="size-3.5" /> Delete
        </button>
      )}
      {error ? (
        <p role="alert" className="text-xs text-red-700">
          {error}
        </p>
      ) : null}
    </div>
  );
}
