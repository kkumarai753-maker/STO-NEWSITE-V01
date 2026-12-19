import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ContentForm } from "@/components/admin/content/content-form";
import { Back, PreviewLink } from "@/components/admin/content/links";
import { AdminPageHeader, Alert, Card } from "@/components/admin/ui";
import { formatDateTime } from "@/lib/admin";
import { getSection } from "@/lib/content/sections";
import { adminRequest, type ContentItem } from "@/lib/server/admin-api";
import { loadPickerMedia, unwrap } from "@/lib/server/admin-content";
import { requireAdmin } from "@/lib/server/admin-session";
import { saveItem } from "../../actions";

export const metadata: Metadata = { title: "Edit content" };

export default async function EditItemPage({ params, searchParams }: PageProps<"/admin/content/[section]/[id]">) {
  const { token, admin } = await requireAdmin();
  const { section: key, id } = await params;
  const section = getSection(key);
  if (!section || section.kind !== "collection" || !/^[A-Za-z0-9_-]{1,40}$/.test(id)) notFound();
  const [item, media] = await Promise.all([
    adminRequest<ContentItem>(`/collections/${section.key}/${id}`, { token }).then((r) => unwrap(r, section.title)),
    loadPickerMedia(token),
  ]);
  const justCreated = (await searchParams).saved === "1";
  const title = section.titleField ? String(item.data[section.titleField] ?? "") : "";
  const blogLink = section.key === "blog" && item.published ? `/blog/${String(item.data.slug)}` : null;

  return (
    <div className="flex flex-col gap-6">
      <Back href={`/admin/content/${section.key}`} label={section.title} />
      <AdminPageHeader
        eyebrow={section.title}
        title={title || "Edit"}
        description={`Last saved ${formatDateTime(item.updated_at, admin.timezone)}`}
        actions={<PreviewLink section={blogLink ? { ...section, preview: blogLink } : section} />}
      />
      {justCreated ? <Alert tone="success">Created. You can keep editing below.</Alert> : null}
      <Card className="p-5 pb-0 sm:p-6 sm:pb-0">
        <ContentForm
          section={section.key}
          fields={section.fields}
          initial={item.data}
          action={saveItem}
          media={media}
          hidden={{ id: item.id }}
          published={item.published}
        />
      </Card>
    </div>
  );
}
