import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, Mail, MessageCircle, Phone } from "lucide-react";
import { NoteForm, NoteDelete, ReplyForm } from "@/components/admin/record-thread";
import { RecordActions } from "@/components/admin/record-actions";
import { PublishTestimonial } from "@/components/admin/publish-testimonial";
import { AdminPageHeader, Card, CardHeader, StatusBadge } from "@/components/admin/ui";
import { formatDateTime } from "@/lib/admin";
import { formSourceLabels } from "@/lib/form-sources";
import { siteConfig } from "@/config/site";
import { adminRequest, type Contact, type ContactNote, type EmailStatus } from "@/lib/server/admin-api";
import { unwrap } from "@/lib/server/admin-content";
import { requireAdmin } from "@/lib/server/admin-session";

export const metadata: Metadata = { title: "Enquiry" };

export default async function RecordPage({ params }: PageProps<"/admin/records/[id]">) {
  const { token, admin } = await requireAdmin();
  const id = Number((await params).id);
  if (!Number.isInteger(id) || id < 1) notFound();
  const [contact, notes, email] = await Promise.all([
    adminRequest<Contact>(`/contacts/${id}`, { token }).then((r) => unwrap(r, "This record")),
    adminRequest<ContactNote[]>(`/contacts/${id}/notes`, { token }).then((r) => unwrap(r, "Notes")),
    adminRequest<EmailStatus>("/email-status", { token }).then((r) => (r.ok ? r.data : { configured: false, sender: "" })),
  ]);
  const tz = admin.timezone;
  const phoneDigits = contact.phone?.replace(/[^\d]/g, "") ?? "";
  const firstName = contact.name.split(/\s+/)[0] ?? contact.name;
  const subject = `Re: your message to ${siteConfig.name}`;
  const greeting = `Hi ${firstName},\n\nThank you for contacting ${siteConfig.name}.\n\n\n\nBest regards,\n${admin.name}\n${siteConfig.name}`;

  return (
    <div className="flex flex-col gap-6">
      <Link href="/admin/records" className="inline-flex w-fit items-center gap-1 text-sm text-text-muted hover:text-text">
        <ChevronLeft className="size-4" aria-hidden /> Enquiries & feedback
      </Link>
      <AdminPageHeader
        eyebrow={`#${contact.id} · ${formSourceLabels[contact.source] ?? contact.source}`}
        title={contact.name}
        description={`Received ${formatDateTime(contact.created_at, tz)}`}
        actions={<StatusBadge status={contact.status} />}
      />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="flex flex-col gap-6">
          <Card className="p-5 sm:p-6">
            <h2 className="text-sm font-medium text-text-muted">Message</h2>
            <p className="mt-3 text-[0.9375rem] leading-relaxed whitespace-pre-line text-text">{contact.message}</p>
          </Card>

          <Card>
            <CardHeader
              title="Reply by email"
              description={
                email.configured
                  ? `Sent from ${email.sender}. Replies from the customer come back to your inbox.`
                  : "Email sending isn't set up on the backend yet, so this opens your own email app instead."
              }
            />
            <div className="p-5 sm:p-6">
              <ReplyForm id={contact.id} to={contact.email} subject={subject} body={greeting} canSend={email.configured} />
            </div>
          </Card>

          <Card>
            <CardHeader title="Notes & history" description="Private notes for your team. Replies sent from here are kept too." />
            <div className="flex flex-col gap-4 p-5 sm:p-6">
              <NoteForm id={contact.id} />
              {notes.length ? (
                <ol className="flex flex-col gap-3">
                  {notes.map((n) => (
                    <li key={n.id} className="rounded-2xl border border-line bg-surface-2/50 p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-text-muted">
                        <span>
                          <strong className="font-medium text-text">{n.kind === "reply" ? "Email reply" : "Note"}</strong> by{" "}
                          {n.author || "Admin"} · <time dateTime={n.created_at}>{formatDateTime(n.created_at, tz)}</time>
                        </span>
                        {n.kind === "note" ? <NoteDelete id={contact.id} note={n.id} /> : null}
                      </div>
                      {n.subject ? <p className="mt-2 text-sm font-medium text-text">{n.subject}</p> : null}
                      <p className="mt-1 text-sm whitespace-pre-line text-text">{n.body}</p>
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="text-sm text-text-muted">No notes yet.</p>
              )}
            </div>
          </Card>
        </div>

        <aside className="flex flex-col gap-6">
          <Card className="flex flex-col gap-4 p-5">
            <h2 className="text-sm font-medium text-text-muted">Contact</h2>
            <a href={`mailto:${contact.email}`} className="flex items-center gap-2 text-sm break-all text-text hover:underline">
              <Mail className="size-4 shrink-0 text-text-muted" aria-hidden /> {contact.email}
            </a>
            {contact.phone ? (
              <>
                <a href={`tel:+${phoneDigits}`} className="flex items-center gap-2 text-sm text-text hover:underline">
                  <Phone className="size-4 shrink-0 text-text-muted" aria-hidden /> {contact.phone}
                </a>
                <a
                  href={`https://wa.me/${phoneDigits}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 text-sm text-text hover:underline"
                >
                  <MessageCircle className="size-4 shrink-0 text-text-muted" aria-hidden /> WhatsApp
                </a>
              </>
            ) : (
              <p className="text-sm text-subtle">No phone given.</p>
            )}
          </Card>
          {contact.source === "feedback" && contact.details ? (
            <Card className="flex flex-col gap-3 p-5">
              <h2 className="text-sm font-medium text-text-muted">Happy clients</h2>
              {contact.details.consent === true ? (
                <>
                  <p className="text-sm text-text">
                    The client allowed us to show this feedback ({String(contact.details.rating ?? "?")}/5 stars).
                  </p>
                  <PublishTestimonial id={contact.id} />
                </>
              ) : (
                <p className="text-sm text-subtle">The client did not allow this feedback to be shown on the website.</p>
              )}
            </Card>
          ) : null}
          <Card className="flex flex-col gap-3 p-5">
            <h2 className="text-sm font-medium text-text-muted">Status</h2>
            <RecordActions id={contact.id} status={contact.status} name={contact.name} />
          </Card>
        </aside>
      </div>
    </div>
  );
}
