import { TemplateGallery } from "@/components/templates/template-gallery";
import { pageMetadata } from "@/lib/seo";
import { getCollection } from "@/lib/server/content";
export const metadata = pageMetadata("/templates");
export default async function TemplatesPage() {
  const demos = await getCollection("live_demos");
  return (
    <div className="pt-[var(--nav-height)]">
      <TemplateGallery demos={demos} standalone />
    </div>
  );
}
