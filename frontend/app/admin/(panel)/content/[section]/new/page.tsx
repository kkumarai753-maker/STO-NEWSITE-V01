import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ContentForm } from "@/components/admin/content/content-form";
import { Back, PreviewLink } from "@/components/admin/content/links";
import { AdminPageHeader, Card } from "@/components/admin/ui";
import { getSection } from "@/lib/content/sections";
import { loadPickerMedia } from "@/lib/server/admin-content";
import { requireAdmin } from "@/lib/server/admin-session";
import { saveItem } from "../../actions";

export const metadata: Metadata = { title: "Add content" };

export default async function NewItemPage({ params }: PageProps<"/admin/content/[section]/new">) {
  const { token } = await requireAdmin();
  const section = getSection((await params).section);
  if (!section || section.kind !== "collection") notFound();
  const media = await loadPickerMedia(token);

  return (
    <div className="flex flex-col gap-6">
      <Back href={`/admin/content/${section.key}`} label={section.title} />
      <AdminPageHeader eyebrow={section.title} title="Add new" actions={<PreviewLink section={section} />} />
      <Card className="p-5 pb-0 sm:p-6 sm:pb-0">
        <ContentForm
          section={section.key}
          fields={section.fields}
          initial={section.blank ?? {}}
          action={saveItem}
          media={media}
          published
          redirectBase={`/admin/content/${section.key}`}
        />
      </Card>
    </div>
  );
}
