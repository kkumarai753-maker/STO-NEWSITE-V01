import { TemplateGallery } from "@/components/templates/template-gallery";
import { pageMetadata } from "@/lib/seo";
export const metadata = pageMetadata("/templates");
export default function TemplatesPage() {
  return (
    <div className="pt-[var(--nav-height)]">
      <TemplateGallery standalone />
    </div>
  );
}
