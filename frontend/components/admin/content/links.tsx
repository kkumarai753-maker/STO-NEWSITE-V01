import Link from "next/link";
import { ChevronLeft, ExternalLink } from "lucide-react";
import type { Section } from "@/lib/content/sections";

export function Back({ href = "/admin/content", label = "Website content" }: { href?: string; label?: string }) {
  return (
    <Link href={href} className="inline-flex w-fit items-center gap-1 text-sm text-text-muted hover:text-text">
      <ChevronLeft className="size-4" aria-hidden /> {label}
    </Link>
  );
}

export function PreviewLink({ section }: { section: Section }) {
  return section.preview ? (
    <Link href={section.preview} target="_blank" className="inline-flex items-center gap-1.5 text-sm text-text-muted hover:text-text">
      See it on the website <ExternalLink className="size-3.5" aria-hidden />
    </Link>
  ) : null;
}
