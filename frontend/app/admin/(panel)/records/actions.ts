"use server";

import { revalidatePath } from "next/cache";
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
