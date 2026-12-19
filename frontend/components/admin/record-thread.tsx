"use client";

/**
 * Enquiry detail: reply by email (or open the admin's own email app when the
 * backend can't send), add a private note, delete a note.
 * Why client: pending states and the form reset after sending.
 */
import { useActionState, useState } from "react";
import { LoaderCircle, Send, StickyNote, X } from "lucide-react";
import { addNote, deleteNote, sendReply, type RecordActionState } from "@/app/admin/(panel)/records/actions";
import { Alert } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";

const IDLE: RecordActionState = { ok: true };

export function ReplyForm({
  id,
  to,
  subject: initialSubject,
  body: initialBody,
  canSend,
}: {
  id: number;
  to: string;
  subject: string;
  body: string;
  canSend: boolean;
}) {
  const [state, action, pending] = useActionState(sendReply, IDLE);
  const [subject, setSubject] = useState(initialSubject);
  const [body, setBody] = useState(initialBody);
  const [handled, setHandled] = useState(state);
  if (state !== handled) {
    setHandled(state);
    if (state.ok) setBody(initialBody);
  }
  const mailto = `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="id" value={id} />
      <p className="text-sm text-text-muted">
        To: <span className="text-text">{to}</span>
      </p>
      <div className="flex flex-col gap-2">
        <label htmlFor="reply-subject" className="text-sm font-medium text-text">
          Subject
        </label>
        <input
          id="reply-subject"
          name="subject"
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          maxLength={200}
          required
          className="field-control"
        />
      </div>
      <div className="flex flex-col gap-2">
        <label htmlFor="reply-body" className="text-sm font-medium text-text">
          Message
        </label>
        <textarea
          id="reply-body"
          name="body"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          rows={9}
          maxLength={8000}
          required
          className="field-control min-h-48 resize-y py-3"
        />
      </div>
      {state !== IDLE && state.message ? <Alert tone={state.ok ? "success" : "error"}>{state.message}</Alert> : null}
      <div className="flex flex-wrap gap-2">
        {canSend ? (
          <Button type="submit" disabled={pending}>
            {pending ? <LoaderCircle className="size-4 animate-spin" aria-hidden /> : <Send className="size-4" aria-hidden />}
            Send reply
          </Button>
        ) : null}
        <Button asChild variant={canSend ? "ghost" : "primary"}>
          <a href={mailto}>
            <Send className="size-4" aria-hidden /> {canSend ? "Open in my email app" : "Reply in my email app"}
          </a>
        </Button>
      </div>
    </form>
  );
}

export function NoteForm({ id }: { id: number }) {
  const [state, action, pending] = useActionState(addNote, IDLE);
  return (
    <form action={action} className="flex flex-col gap-2">
      <input type="hidden" name="id" value={id} />
      <label htmlFor="note-body" className="sr-only">
        New note
      </label>
      <textarea
        id="note-body"
        name="body"
        rows={2}
        maxLength={4000}
        placeholder="Add a note, e.g. “Called, sending a quote on Monday.”"
        className="field-control min-h-20 resize-y py-3"
      />
      <div className="flex items-center gap-3">
        <Button type="submit" variant="outline" size="sm" disabled={pending}>
          {pending ? <LoaderCircle className="size-4 animate-spin" aria-hidden /> : <StickyNote className="size-4" aria-hidden />}
          Add note
        </Button>
        {state !== IDLE && state.message ? (
          <p role={state.ok ? "status" : "alert"} className={state.ok ? "text-sm text-success" : "text-sm text-danger"}>
            {state.message}
          </p>
        ) : null}
      </div>
    </form>
  );
}

export function NoteDelete({ id, note }: { id: number; note: number }) {
  const [state, action, pending] = useActionState(deleteNote, IDLE);
  return (
    <form action={action} className="flex items-center gap-2">
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="note" value={note} />
      {!state.ok ? <span className="text-danger">{state.message}</span> : null}
      <button type="submit" disabled={pending} aria-label="Delete note" title="Delete note" className="rounded p-1 hover:bg-tint/6 hover:text-danger">
        <X className="size-3.5" aria-hidden />
      </button>
    </form>
  );
}
