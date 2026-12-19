import "server-only";
import { notFound, redirect } from "next/navigation";
import { adminRequest, type ApiResult, type MediaList } from "@/lib/server/admin-api";

/**
 * Loaders for the admin content pages. An expired session goes to the login
 * page, a missing item to the 404 page, and a backend outage throws to the
 * admin error boundary.
 */
export function unwrap<T>(res: ApiResult<T>, what: string): T {
  if (res.ok) return res.data;
  if (res.reason === "unauthorized") redirect("/admin/login?reason=expired");
  if (res.status === 404) notFound();
  throw new Error(`${what} is unavailable: ${res.message ?? "the backend did not respond"}.`);
}

/** The newest pictures, for the picker in the content editors. */
export async function loadPickerMedia(token: string) {
  const res = await adminRequest<MediaList>("/media?limit=200", { token });
  return res.ok ? res.data.items : [];
}
