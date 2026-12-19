import { adminFetchRaw } from "@/lib/server/admin-api";
import { getSessionToken } from "@/lib/server/admin-session";

/** Enquiries as a CSV file (opens in Excel), with the same filters as the list. */
export async function GET(request: Request) {
  const token = await getSessionToken();
  if (!token) return Response.redirect(new URL("/admin/login", request.url), 303);

  const incoming = new URL(request.url).searchParams;
  const query = new URLSearchParams();
  for (const key of ["q", "source", "status", "period"]) {
    const value = incoming.get(key);
    if (value) query.set(key, value.slice(0, 200));
  }
  const res = await adminFetchRaw(`/contacts-export${query.size ? `?${query}` : ""}`, token);
  if (!res) return new Response("The admin service is unavailable. Please try again.", { status: 502 });
  if (res.status === 401) return Response.redirect(new URL("/admin/login?reason=expired", request.url), 303);
  if (!res.ok) return new Response("Could not export. Please try again.", { status: 502 });

  const day = new Date().toISOString().slice(0, 10);
  return new Response(res.body, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="enquiries-${day}.csv"`,
      "Cache-Control": "private, no-store",
    },
  });
}
