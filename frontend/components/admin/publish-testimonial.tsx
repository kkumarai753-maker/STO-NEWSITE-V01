"use client";

/** One click: show this feedback as a Happy clients card. Why client: pending and result states. */
import Link from "next/link";
import { useActionState } from "react";
import { LoaderCircle, Sparkles } from "lucide-react";
import { publishTestimonial, type RecordActionState } from "@/app/admin/(panel)/records/actions";
import { Alert } from "./ui";

const IDLE: RecordActionState = { ok: false };

export function PublishTestimonial({ id }: { id: number }) {
  const [state, action, pending] = useActionState(publishTestimonial, IDLE);
  if (state.ok) {
    return (
      <Alert tone="success">
        {state.message}{" "}
        <Link href="/admin/content/testimonials" className="font-medium underline underline-offset-2">
          Edit or hide it
        </Link>
      </Alert>
    );
  }
  return (
    <form action={action} className="flex flex-col gap-2">
      <input type="hidden" name="id" value={id} />
      {state.message && !pending ? <Alert tone="error">{state.message}</Alert> : null}
      <button
        type="submit"
        disabled={pending}
        className="inline-flex h-10 items-center justify-center gap-2 rounded-full bg-primary px-4 text-sm font-medium text-on-primary hover:bg-(--primary-fill-hover) disabled:opacity-70"
      >
        {pending ? <LoaderCircle className="size-4 animate-spin" aria-hidden /> : <Sparkles className="size-4" aria-hidden />}
        Publish as happy client
      </button>
    </form>
  );
}
