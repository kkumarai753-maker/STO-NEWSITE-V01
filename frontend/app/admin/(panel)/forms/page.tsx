import type { Metadata } from "next";
import { ContentForm, ResetButton } from "@/components/admin/content/content-form";
import { PreviewLink } from "@/components/admin/content/links";
import { AdminPageHeader, Alert, Card, CardHeader } from "@/components/admin/ui";
import { builtInSetting } from "@/lib/content/defaults";
import { getSection, type Section } from "@/lib/content/sections";
import type { SettingKey } from "@/lib/content/types";
import { adminRequest, type EmailStatus, type SettingRead } from "@/lib/server/admin-api";
import { unwrap } from "@/lib/server/admin-content";
import { requireAdmin } from "@/lib/server/admin-session";
import { resetSetting, saveSetting } from "../content/actions";

export const metadata: Metadata = { title: "Forms & email alerts" };

export default async function FormsPage({ searchParams }: PageProps<"/admin/forms">) {
  const restored = String((await searchParams).restored ?? "editor");
  const { token } = await requireAdmin();
  const forms = getSection("forms") as Section;
  const alerts = getSection("notifications") as Section;
  const [formSetting, alertSetting, email] = await Promise.all([
    adminRequest<SettingRead>("/settings/forms", { token }).then((r) => unwrap(r, "Form settings")),
    adminRequest<SettingRead>("/settings/notifications", { token }).then((r) => unwrap(r, "Alert settings")),
    adminRequest<EmailStatus>("/email-status", { token }).then((r) => unwrap(r, "Email status")),
  ]);

  const editor = (section: Section, setting: SettingRead) => (
    <Card className="pb-0">
      <CardHeader
        title={section.title}
        description={section.description}
        action={
          <div className="flex items-center gap-3">
            <PreviewLink section={section} />
            {setting.value ? <ResetButton section={section.key} action={resetSetting} /> : null}
          </div>
        }
      />
      <div className="p-5 pb-0 sm:p-6 sm:pb-0">
        <ContentForm
          key={restored}
          section={section.key}
          fields={section.fields}
          initial={(setting.value ?? builtInSetting(section.key as SettingKey)) as Record<string, unknown>}
          action={saveSetting}
          media={[]}
        />
      </div>
    </Card>
  );

  return (
    <div className="flex flex-col gap-8">
      <AdminPageHeader
        eyebrow="Website"
        title="Forms & email alerts"
        description="Change what the customer enquiry form asks, and get an email the moment someone sends one. Every submission is also saved under Enquiries & feedback."
      />
      {email.configured ? (
        <Alert tone="success">
          Email is set up. Alerts and replies are sent from <strong>{email.sender}</strong>.
        </Alert>
      ) : (
        <Alert tone="info">
          Email sending is not set up yet, so alerts and replies from the admin can&apos;t be sent. Add{" "}
          <code>HOSTINGER_MAIL_TOKEN</code> and <code>HOSTINGER_MAILBOX_ID</code> (your Hostinger Email mailbox) or{" "}
          <code>RESEND_API_KEY</code> and <code>NOTIFY_FROM</code> to the backend&apos;s environment variables on Vercel,
          then redeploy the backend. Until then, enquiries are still saved
          here and you can reply from your own email app.
        </Alert>
      )}
      {editor(alerts, alertSetting)}
      {editor(forms, formSetting)}
    </div>
  );
}
