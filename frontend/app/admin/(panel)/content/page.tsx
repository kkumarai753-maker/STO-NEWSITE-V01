import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ExternalLink } from "lucide-react";
import { AdminPageHeader, Card } from "@/components/admin/ui";
import { sections } from "@/lib/content/sections";
import { adminRequest, type ContentItem, type SettingRead } from "@/lib/server/admin-api";
import { unwrap } from "@/lib/server/admin-content";
import { requireAdmin } from "@/lib/server/admin-session";
import { formatDateTime } from "@/lib/admin";

export const metadata: Metadata = { title: "Website content" };

const HUB = [
  "business",
  "hero",
  "home_services",
  "offers",
  "offers_section",
  "reels",
  "reels_section",
  "testimonials",
  "happy_clients",
  "feedback_page",
  "live_demos",
  "international",
  "arabic_phrases",
  "gallery",
  "blog",
  "faq",
];

export default async function ContentHubPage() {
  const { token, admin } = await requireAdmin();
  const list = sections.filter((s) => HUB.includes(s.key));
  const results = await Promise.all(
    list.map((s) =>
      s.kind === "setting"
        ? adminRequest<SettingRead>(`/settings/${s.key}`, { token })
        : adminRequest<ContentItem[]>(`/collections/${s.key}`, { token }),
    ),
  );
  const data = results.map((r) => unwrap<SettingRead | ContentItem[]>(r, "Website content"));

  return (
    <div className="flex flex-col gap-8">
      <AdminPageHeader
        eyebrow="Website"
        title="Website content"
        description="Change the words, pictures and links on sunrisetechorigin.com. Saved changes go live within seconds. Anything you haven't edited keeps showing the built-in content."
        actions={
          <Link href="/" target="_blank" className="inline-flex items-center gap-1.5 text-sm text-text-muted hover:text-text">
            Open the website <ExternalLink className="size-3.5" aria-hidden />
          </Link>
        }
      />
      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {list.map((section, i) => {
          const entry = data[i];
          let status: string;
          if (Array.isArray(entry)) {
            const live = entry.filter((e) => e.published).length;
            status = entry.length
              ? `${entry.length} item${entry.length === 1 ? "" : "s"} · ${live} on the website`
              : section.importable
                ? "Showing built-in content"
                : "Nothing added yet";
          } else {
            status = entry.value
              ? `Edited ${entry.updated_at ? formatDateTime(entry.updated_at, admin.timezone) : ""}`
              : "Showing built-in content";
          }
          return (
            <li key={section.key}>
              <Link href={`/admin/content/${section.key}`} className="group block h-full">
                <Card className="flex h-full flex-col gap-3 p-5 transition-shadow group-hover:shadow-lg sm:p-6">
                  <h2 className="flex items-center justify-between text-base font-semibold tracking-tight text-text">
                    {section.title}
                    <ArrowRight className="size-4 text-text-muted transition-transform group-hover:translate-x-0.5" aria-hidden />
                  </h2>
                  <p className="text-sm text-text-muted">{section.summary}</p>
                  <p className="mt-auto text-xs font-medium text-subtle">{status}</p>
                </Card>
              </Link>
            </li>
          );
        })}
      </ul>
      <Card className="flex flex-col gap-2 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div>
          <h2 className="text-base font-semibold tracking-tight text-text">Pictures, forms and email alerts</h2>
          <p className="text-sm text-text-muted">Upload pictures once and reuse them anywhere. Change the enquiry form and where alerts go.</p>
        </div>
        <div className="flex gap-4 text-sm font-medium">
          <Link href="/admin/media" className="text-brand hover:underline">Media library</Link>
          <Link href="/admin/forms" className="text-brand hover:underline">Forms & email alerts</Link>
        </div>
      </Card>
    </div>
  );
}
