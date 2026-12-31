import { ARABIC } from "@/lib/content/arabic";
import { getCollection } from "@/lib/server/content";

/** The Arabic dictionary: built-in phrases plus those saved in the admin (which win). */
export async function GET() {
  const saved = await getCollection("arabic_phrases");
  const dictionary: Record<string, string> = { ...ARABIC };
  for (const entry of saved) {
    const english = entry.english.split(/\s+/).join(" ").trim();
    if (english && entry.arabic.trim()) dictionary[english] = entry.arabic.trim();
  }
  return Response.json(dictionary, {
    headers: { "Cache-Control": "public, max-age=300, s-maxage=300, stale-while-revalidate=86400" },
  });
}
