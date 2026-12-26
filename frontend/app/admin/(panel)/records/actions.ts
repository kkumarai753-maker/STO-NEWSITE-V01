"use server";

import { revalidatePath, updateTag } from "next/cache";
import { CONTENT_TAG } from "@/lib/content/tag";
import { redirect } from "next/navigation";
import { CONTACT_STATUSES, adminRequest, type ContactStatus } from "@/lib/server/admin-api";
import { requireAdmin } from "@/lib/server/admin-session";

export type RecordActionState = { ok: boolean; message?: string };

function readId(data: FormData) {
  const id = Number(data.get("id"));
  return Number.isInteger(id) && id > 0 ? id : null;
}

/** Move a record to New, Contacted, Closed or Spam. */
export async function setRecordStatus(_prev: RecordActionState, data: FormData): Promise<RecordActionState> {
  const { token } = await requireAdmin();
  const id = readId(data);
  const status = String(data.get("status")) as ContactStatus;
  if (!id || !CONTACT_STATUSES.includes(status)) return { ok: false, message: "Invalid record." };
  const res = await adminRequest(`/contacts/${id}/status`, { token, method: "POST", body: { status } });
  if (!res.ok) {
    if (res.reason === "unauthorized") redirect("/admin/login?reason=expired");
    return { ok: false, message: res.message ?? "Could not update the status. Please try again." };
  }
  revalidatePath("/admin", "layout");
  return { ok: true };
}

/** Delete a record for good (spam, test entries, or on request). */
export async function deleteRecord(_prev: RecordActionState, data: FormData): Promise<RecordActionState> {
  const { token } = await requireAdmin();
  const id = readId(data);
  if (!id) return { ok: false, message: "Invalid record." };
  const res = await adminRequest(`/contacts/${id}/delete`, { token, method: "POST" });
  if (!res.ok) {
    if (res.reason === "unauthorized") redirect("/admin/login?reason=expired");
    return { ok: false, message: res.message ?? "Could not delete the record. Please try again." };
  }
  revalidatePath("/admin", "layout");
  return { ok: true };
}

/** Turn a feedback the client allowed us to show into a Happy clients card on the website. */
export async function publishTestimonial(_prev: RecordActionState, data: FormData): Promise<RecordActionState> {
  const { token } = await requireAdmin();
  const id = readId(data);
  if (!id) return { ok: false, message: "Invalid record." };
  const res = await adminRequest(`/contacts/${id}/publish-testimonial`, { token, method: "POST" });
  if (!res.ok) {
    if (res.reason === "unauthorized") redirect("/admin/login?reason=expired");
    return { ok: false, message: res.message ?? "Could not publish it. Please try again." };
  }
  updateTag(CONTENT_TAG);
  revalidatePath("/admin", "layout");
  return { ok: true, message: "Published. It now shows in the Happy clients section of the home page." };
}

/** Private note on a record (call notes, follow-ups). */
export async function addNote(_prev: RecordActionState, data: FormData): Promise<RecordActionState> {
  const { token } = await requireAdmin();
  const id = readId(data);
  const body = String(data.get("body") ?? "").trim();
  if (!id) return { ok: false, message: "Invalid record." };
  if (!body) return { ok: false, message: "Write a note first." };
  const res = await adminRequest(`/contacts/${id}/notes`, { token, method: "POST", body: { body: body.slice(0, 4000) } });
  if (!res.ok) {
    if (res.reason === "unauthorized") redirect("/admin/login?reason=expired");
    return { ok: false, message: res.message ?? "Could not save the note." };
  }
  revalidatePath("/admin", "layout");
  return { ok: true, message: "Note saved." };
}

export async function deleteNote(_prev: RecordActionState, data: FormData): Promise<RecordActionState> {
  const { token } = await requireAdmin();
  const id = readId(data);
  const noteId = Number(data.get("note"));
  if (!id || !Number.isInteger(noteId) || noteId < 1) return { ok: false, message: "Invalid note." };
  const res = await adminRequest(`/contacts/${id}/notes/${noteId}/delete`, { token, method: "POST" });
  if (!res.ok) {
    if (res.reason === "unauthorized") redirect("/admin/login?reason=expired");
    return { ok: false, message: res.message ?? "Could not delete the note." };
  }
  revalidatePath("/admin", "layout");
  return { ok: true };
}

/** Email the customer from the admin (sent by the backend; kept on the record). */
export async function sendReply(_prev: RecordActionState, data: FormData): Promise<RecordActionState> {
  const { token } = await requireAdmin();
  const id = readId(data);
  const subject = String(data.get("subject") ?? "").trim();
  const body = String(data.get("body") ?? "").trim();
  if (!id) return { ok: false, message: "Invalid record." };
  if (!subject || !body) return { ok: false, message: "Add a subject and a message." };
  const res = await adminRequest(`/contacts/${id}/reply`, {
    token,
    method: "POST",
    body: { subject: subject.slice(0, 200), body: body.slice(0, 8000) },
  });
  if (!res.ok) {
    if (res.reason === "unauthorized") redirect("/admin/login?reason=expired");
    return { ok: false, message: res.message ?? "The email could not be sent. Please try again." };
  }
  revalidatePath("/admin", "layout");
  return { ok: true, message: "Reply sent. The record is marked as contacted." };
}
