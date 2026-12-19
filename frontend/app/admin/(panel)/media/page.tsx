import type { Metadata } from "next";
import Link from "next/link";
import { MediaGrid, MediaUploader } from "@/components/admin/content/media-library";
import { AdminPageHeader, Card, EmptyState } from "@/components/admin/ui";
import { formatNumber } from "@/lib/admin";
import { adminRequest, type MediaList } from "@/lib/server/admin-api";
import { unwrap } from "@/lib/server/admin-content";
import { requireAdmin } from "@/lib/server/admin-session";

export const metadata: Metadata = { title: "Media library" };

const PER = 48;

export default async function MediaPage({ searchParams }: PageProps<"/admin/media">) {
  const { token } = await requireAdmin();
  const page = Math.max(1, Number((await searchParams).page) || 1);
  const list = unwrap(
    await adminRequest<MediaList>(`/media?limit=${PER}&offset=${(page - 1) * PER}`, { token }),
    "The media library",
  );
  const pages = Math.max(1, Math.ceil(list.total / PER));

  return (
    <div className="flex flex-col gap-8">
      <AdminPageHeader
        eyebrow="Website"
        title="Media library"
        description="Upload pictures here (PNG, JPG, WebP, AVIF or GIF, up to 4 MB each) and use them in slides, the gallery, the blog and testimonials."
      />
      <Card className="p-5 sm:p-6">
        <MediaUploader />
      </Card>
      <Card>
        {list.items.length ? (
          <>
            <p className="px-5 pt-5 text-sm text-text-muted sm:px-6">
              {formatNumber(list.total)} picture{list.total === 1 ? "" : "s"}
            </p>
            <MediaGrid items={list.items} />
            {pages > 1 ? (
              <nav aria-label="Pages" className="flex items-center justify-center gap-4 border-t border-line p-4 text-sm">
                {page > 1 ? <Link href={`/admin/media?page=${page - 1}`} className="text-brand hover:underline">Newer</Link> : null}
                <span className="text-text-muted">Page {page} of {pages}</span>
                {page < pages ? <Link href={`/admin/media?page=${page + 1}`} className="text-brand hover:underline">Older</Link> : null}
              </nav>
            ) : null}
          </>
        ) : (
          <EmptyState title="No pictures yet">Upload your first picture above.</EmptyState>
        )}
      </Card>
    </div>
  );
}
