/**
 * How a reel's video is played: an uploaded file (Vercel Blob) plays in a
 * <video> tag; YouTube and Instagram links play in their own embedded player.
 * The backend only accepts these three kinds of address.
 */
export type ReelSource =
  | { kind: "file"; src: string }
  | { kind: "youtube"; id: string; embed: string; thumb: string }
  | { kind: "instagram"; embed: string }
  | { kind: "unknown" };

export function reelSource(url: string): ReelSource {
  // Videos that ship with the website (public/videos/...).
  if (url.startsWith("/videos/") && !url.includes("..")) return { kind: "file", src: url };
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    return { kind: "unknown" };
  }
  if (u.protocol !== "https:") return { kind: "unknown" };
  const host = u.hostname.toLowerCase();
  if (host.endsWith(".public.blob.vercel-storage.com")) return { kind: "file", src: u.toString() };

  if (host === "youtu.be" || host.endsWith("youtube.com")) {
    const parts = u.pathname.split("/").filter(Boolean);
    const id =
      host === "youtu.be"
        ? parts[0]
        : ["shorts", "embed", "live"].includes(parts[0] ?? "")
          ? parts[1]
          : u.searchParams.get("v");
    if (id && /^[\w-]{6,20}$/.test(id)) {
      const params = new URLSearchParams({ autoplay: "1", playsinline: "1", rel: "0", loop: "1", playlist: id });
      return {
        kind: "youtube",
        id,
        embed: `https://www.youtube-nocookie.com/embed/${id}?${params}`,
        thumb: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
      };
    }
  }

  if (host === "instagram.com" || host === "www.instagram.com") {
    const match = u.pathname.match(/^\/(?:[\w.]+\/)?(reel|reels|p|tv)\/([\w-]+)/);
    if (match) {
      const kind = match[1] === "reels" ? "reel" : match[1];
      return { kind: "instagram", embed: `https://www.instagram.com/${kind}/${match[2]}/embed` };
    }
  }
  return { kind: "unknown" };
}

/** "1.2k" style counts. */
export function shortCount(n: number) {
  if (n < 1000) return String(n);
  if (n < 1_000_000) return `${(n / 1000).toFixed(n < 10_000 ? 1 : 0).replace(/\.0$/, "")}k`;
  return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
}
