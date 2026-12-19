import "server-only";
import { cache } from "react";
import { builtInCollections, builtInSetting } from "@/lib/content/defaults";
import { CONTENT_TAG } from "@/lib/content/tag";
import type { CollectionKey, Entry, SettingKey, Settings } from "@/lib/content/types";

/**
 * Website content saved in the admin panel, read from the backend and cached
 * (tag "content": every admin save expires it, and it refreshes hourly anyway).
 * Whenever nothing is saved, or the backend can't be reached, the content built
 * into the code is used, so the website never breaks because of the backend.
 */
const REVALIDATE = 3600;

async function read<T>(path: string): Promise<T | null> {
  const baseUrl = process.env.BACKEND_API_URL?.replace(/\/$/, "");
  if (!baseUrl) return null;
  try {
    const res = await fetch(`${baseUrl}/api/v1${path}`, {
      headers: { "X-API-Key": process.env.BACKEND_API_KEY ?? "" },
      cache: "force-cache",
      next: { tags: [CONTENT_TAG], revalidate: REVALIDATE },
      signal: AbortSignal.timeout(8_000),
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

/** A setting (business info, hero, forms…), merged over the built-in one so new fields always exist. */
export const getSetting = cache(async <K extends SettingKey>(key: K): Promise<Settings[K]> => {
  const fallback = builtInSetting(key);
  const saved = await read<{ value: Partial<Settings[K]> | null }>(`/content/settings/${key}`);
  return saved?.value ? { ...fallback, ...saved.value } : fallback;
});

/** Published entries of a collection; the built-in entries while none are saved. */
export const getCollection = cache(async <K extends CollectionKey>(key: K): Promise<Entry<K>[]> => {
  const saved = await read<{ id: string; data: Entry<K> }[]>(`/content/collections/${key}`);
  if (saved?.length) return saved.map((item) => ({ ...item.data, id: item.id }));
  return builtInCollections[key] as Entry<K>[];
});
