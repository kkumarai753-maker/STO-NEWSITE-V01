/**
 * Issues a short-lived token so the admin's browser can upload a reel video
 * straight to Vercel Blob (videos are too large to pass through the server).
 * Signed-in admins only; MP4 / WebM / MOV up to 100 MB.
 */
import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/server/admin-session";

const MAX_REEL_BYTES = 100 * 1024 * 1024;

export async function POST(request: Request) {
  const session = await getAdminSession();
  if (session.status !== "ok") return NextResponse.json({ error: "Please sign in again." }, { status: 401 });
  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    return NextResponse.json({ error: "Video storage is not set up (BLOB_READ_WRITE_TOKEN)." }, { status: 503 });
  }
  try {
    const body = (await request.json()) as HandleUploadBody;
    const result = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async (pathname) => {
        if (!pathname.startsWith("reels/")) throw new Error("Invalid upload path.");
        return {
          allowedContentTypes: ["video/mp4", "video/webm", "video/quicktime"],
          maximumSizeInBytes: MAX_REEL_BYTES,
          addRandomSuffix: true,
          cacheControlMaxAge: 60 * 60 * 24 * 365,
        };
      },
    });
    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Upload failed." }, { status: 400 });
  }
}
