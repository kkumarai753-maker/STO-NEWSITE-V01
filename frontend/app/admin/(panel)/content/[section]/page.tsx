import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Plus } from "lucide-react";
import { Back, PreviewLink } from "@/components/admin/content/links";
import { ContentForm, ResetButton } from "@/components/admin/content/content-form";
import { ImportButton, ItemControls } from "@/components/admin/content/item-controls";
import { AdminPageHeader, Alert, Card, EmptyState } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { formatDateTime } from "@/lib/admin";
import { builtInSetting } from "@/lib/content/defaults";
import { getSection } from "@/lib/content/sections";
import type { SettingKey } from "@/lib/content/types";
import { adminRequest, type ContentItem, type SettingRead } from "@/lib/server/admin-api";
import { loadPickerMedia, unwrap } from "@/lib/server/admin-content";
import { requireAdmin } from "@/lib/server/admin-session";
import { importBuiltIn, resetSetting, saveSetting } from "../actions";

export async function generateMetadata({ params }: PageProps<"/admin/content/[section]">): Promise<Metadata> {
  return { title: getSection((await params).section)?.title ?? "Website content" };
}

export default async function ContentSectionPage({ params, searchParams }: PageProps<"/admin/content/[section]">) {
  const { token, admin } = await requireAdmin();
  const section = getSection((await params).section);
  if (!section) notFound();
  if (section.key === "forms" || section.key === "notifications") redirect("/admin/forms");

  if (section.kind === "setting") {
    const [setting, media] = await Promise.all([
      adminRequest<SettingRead>(`/settings/${section.key}`, { token }).then((r) => unwrap(r, section.title)),
      loadPickerMedia(token),
    ]);
    const initial = (setting.value ?? builtInSetting(section.key as SettingKey)) as Record<string, unknown>;
    return (
      <div className="flex flex-col gap-6">
        <Back />
        <AdminPageHeader
          eyebrow="Website content"
          title={section.title}
          description={section.description}
          actions={
            <>
              <PreviewLink section={section} />
              {setting.value ? <ResetButton section={section.key} action={resetSetting} /> : null}
            </>
          }
        />
        {setting.value ? null : (
          <Alert tone="info">The website shows the built-in content. Edit below and save to replace it.</Alert>
        )}
        <Card className="p-5 pb-0 sm:p-6 sm:pb-0">
          {setting.updated_at ? (
            <p className="mb-5 text-xs text-subtle">Last saved {formatDateTime(setting.updated_at, admin.timezone)}</p>
          ) : null}
          <ContentForm
            key={String((await searchParams).restored ?? "editor")}
            section={section.key}
            fields={section.fields}
            initial={initial}
            action={saveSetting}
            media={media}
          />
        </Card>
      </div>
    );
  }

  const items = unwrap(await adminRequest<ContentItem[]>(`/collections/${section.key}`, { token }), section.title);
  const field = (item: ContentItem, name?: string) => (name ? String(item.data[name] ?? "") : "");

  return (
    <div className="flex flex-col gap-6">
      <Back />
      <AdminPageHeader
        eyebrow="Website content"
        title={section.title}
        description={section.description}
        actions={
          <>
            <PreviewLink section={section} />
            <Button asChild>
              <Link href={`/admin/content/${section.key}/new`}>
                <Plus className="size-4" aria-hidden /> Add new
              </Link>
            </Button>
          </>
        }
      />
      <Card>
        {items.length ? (
          <ul className="divide-y divide-line">
            {items.map((item, index) => {
              const image = field(item, section.imageField);
              return (
                <li key={item.id} className="flex flex-wrap items-center gap-4 px-5 py-4 sm:px-6">
                  <span className="w-6 text-center text-xs text-subtle tabular-nums">{index + 1}</span>
                  {section.imageField ? (
                    <span className="grid h-12 w-16 shrink-0 place-items-center overflow-hidden rounded-lg border border-line bg-surface-2">
                      {/* eslint-disable-next-line @next/next/no-img-element -- admin thumbnail */}
                      {image ? <img src={image} alt="" loading="lazy" className="size-full object-cover" /> : null}
                    </span>
                  ) : null}
                  <Link href={`/admin/content/${section.key}/${item.id}`} className="min-w-0 flex-1 basis-48">
                    <span className="block truncate font-medium text-text hover:underline">
                      {field(item, section.titleField) || "Untitled"}
                    </span>
                    <span className="block truncate text-sm text-text-muted">
                      {field(item, section.subtitleField)}
                      {item.published ? "" : " · Hidden"}
                    </span>
                  </Link>
                  <ItemControls
                    section={section.key}
                    id={item.id}
                    published={item.published}
                    first={index === 0}
                    last={index === items.length - 1}
                  />
                </li>
              );
            })}
          </ul>
        ) : (
          <EmptyState
            title={section.importable ? "Showing the built-in content" : "Nothing here yet"}
            action={
              <div className="flex flex-wrap justify-center gap-2">
                {section.importable ? <ImportButton section={section.key} action={importBuiltIn} /> : null}
                <Button asChild variant={section.importable ? "outline" : "primary"}>
                  <Link href={`/admin/content/${section.key}/new`}>
                    <Plus className="size-4" aria-hidden /> Add new
                  </Link>
                </Button>
              </div>
            }
          >
            {section.importable
              ? "The website shows the items built into the code. Copy them here to edit, hide or reorder them, or start fresh with your own. As soon as anything is added here, only these items are shown."
              : "Add the first one and it appears on the website."}
          </EmptyState>
        )}
      </Card>
    </div>
  );
}
