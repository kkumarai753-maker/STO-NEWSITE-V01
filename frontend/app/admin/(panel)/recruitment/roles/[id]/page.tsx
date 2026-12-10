import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/server/admin-session";
import { adminRequest } from "@/lib/server/admin-api";
import type { CareerRole } from "@/lib/careers";
import { RoleDetail } from "@/components/careers/role-detail";
import { RoleEditor } from "@/components/careers/role-editor";
const BLANK_ROLE: CareerRole = {
  id: "new",
  slug: "",
  status: "Draft",
  title: "",
  category: "website-development",
  function: "Sales",
  headline: "",
  summary: "",
  responsibilities: [""],
  skills: [""],
  work_samples: "",
  image: "",
  display_order: 1,
};

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { token } = await requireAdmin();
  const { id } = await params;
  const result = await adminRequest<{ roles: CareerRole[] }>("/careers", {
    token,
  });
  if (!result.ok) throw Error("Recruitment is unavailable.");
  if (id === "new") {
    const next = Math.max(0, ...result.data.roles.map((r) => r.display_order)) + 1;
    return (
      <div className="space-y-10">
        <Link href="/admin/recruitment" className="text-primary underline">
          Back to Recruitment
        </Link>
        <h1 className="text-heading-1">New role</h1>
        <section className="rounded-2xl border border-line bg-white p-6">
          <p className="mb-6 text-sm text-text-muted">
            Saved as a Draft by default, so nothing is public until you set it to Open.
          </p>
          <RoleEditor role={{ ...BLANK_ROLE, display_order: Math.min(next, 100) }} />
        </section>
      </div>
    );
  }
  const role = result.data.roles.find((r) => r.id === id);
  if (!role) notFound();
  return (
    <div className="space-y-10">
      <Link href="/admin/recruitment" className="text-primary underline">
        Back to Recruitment
      </Link>
      <h1 className="text-heading-1">{role.title}</h1>
      <RoleDetail role={role} preview />
      <section className="rounded-2xl border border-line bg-white p-6">
        <h2 className="mb-6 text-heading-2">Edit role</h2>
        <RoleEditor role={role} />
      </section>
    </div>
  );
}
