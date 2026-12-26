import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { LogoFull } from "@/components/brand/logo";

/** Centred card used by the signed-out admin pages (forgot / reset password). */
export function AuthCard({ title, description, children }: { title: string; description: string; children: ReactNode }) {
  return (
    <section className="grid min-h-dvh place-items-center px-4 py-12">
      <div className="w-full max-w-md">
        <Link href="/" aria-label="Back to website" className="mx-auto block w-fit rounded-lg">
          <LogoFull className="w-48" />
        </Link>
        <div className="surface-card mt-8 rounded-3xl p-6 sm:p-8">
          <h1 className="text-2xl font-semibold tracking-[-0.03em] text-text">{title}</h1>
          <p className="mt-1.5 text-sm text-text-muted">{description}</p>
          <div className="mt-6 flex flex-col gap-5">{children}</div>
        </div>
        <p className="mt-6 text-center">
          <Link
            href="/admin/login"
            className="inline-flex items-center gap-1.5 text-sm text-text-muted transition-colors hover:text-text"
          >
            <ArrowLeft className="size-3.5" aria-hidden /> Back to sign in
          </Link>
        </p>
      </div>
    </section>
  );
}

export const authButton =
  "inline-flex h-12 items-center justify-center gap-2 rounded-full bg-primary px-6 text-[0.9375rem] font-medium text-on-primary shadow-[inset_0_1px_0_rgb(255_255_255/0.1),0_12px_28px_-16px_rgb(0_0_0/0.6)] transition-[background-color,box-shadow] duration-200 hover:bg-(--primary-fill-hover) disabled:cursor-wait disabled:opacity-80";
