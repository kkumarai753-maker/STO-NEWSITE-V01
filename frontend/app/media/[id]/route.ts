/**
 * Pictures uploaded in the admin media library, served from this site's own
 * origin (so they work with the CSP and next/image). The bytes come from the
 * backend, which needs the API key; uploads never change, so they cache for a year.
 */
const ID = /^[A-Za-z0-9_-]{8,40}$/;

export async function GET(_request: Request, { params }: RouteContext<"/media/[id]">) {
  const { id } = await params;
  const baseUrl = process.env.BACKEND_API_URL?.replace(/\/$/, "");
  if (!ID.test(id) || !baseUrl) return new Response("Not found", { status: 404 });

  try {
    const res = await fetch(`${baseUrl}/api/v1/media/${id}`, {
      headers: { "X-API-Key": process.env.BACKEND_API_KEY ?? "" },
      cache: "no-store",
      signal: AbortSignal.timeout(20_000),
    });
    if (!res.ok) return new Response("Not found", { status: res.status === 404 ? 404 : 502 });
    const type = res.headers.get("content-type") ?? "";
    if (!type.startsWith("image/") || type.includes("svg")) return new Response("Not found", { status: 404 });
    return new Response(res.body, {
      headers: {
        "Content-Type": type,
        "Cache-Control": "public, max-age=31536000, s-maxage=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
        "Content-Security-Policy": "default-src 'none'",
      },
    });
  } catch {
    return new Response("Unavailable", { status: 502 });
  }
}
