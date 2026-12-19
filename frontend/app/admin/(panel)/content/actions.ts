"use server";

import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { CONTENT_TAG } from "@/lib/content/tag";
import { importable } from "@/lib/content/defaults";
import { getSection } from "@/lib/content/sections";
import type { CollectionKey } from "@/lib/content/types";
import { adminRequest, type ApiResult, type ContentItem, type MediaAsset } from "@/lib/server/admin-api";
import { requireAdmin } from "@/lib/server/admin-session";

export type ContentActionState = { ok: boolean; message?: string; id?: string };

const ID = /^[A-Za-z0-9_-]{1,40}$/;

/** Shared handling: expired session → login; success → refresh the website and the admin. */
function finish<T>(res: ApiResult<T>, fallback: string): { ok: true; data: T } | { ok: false; message: string } {
  if (!res.ok) {
    if (res.reason === "unauthorized") redirect("/admin/login?reason=expired");
    return { ok: false, message: res.message ?? fallback };
  }
  updateTag(CONTENT_TAG);
  // Every page can show edited content (header, footer, slides…): refresh them all.
  revalidatePath("/", "layout");
  return res;
}

function parseJson(raw: FormDataEntryValue | null): Record<string, unknown> | null {
  if (typeof raw !== "string") return null;
  try {
    const value: unknown = JSON.parse(raw);
    return value && typeof value === "object" && !Array.isArray(value) ? (value as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

function collectionKey(data: FormData): CollectionKey | null {
  const section = getSection(String(data.get("section")));
  return section?.kind === "collection" ? (section.key as CollectionKey) : null;
}

// ---- Settings ------------------------------------------------------------------------

export async function saveSetting(_prev: ContentActionState, data: FormData): Promise<ContentActionState> {
  const { token } = await requireAdmin();
  const section = getSection(String(data.get("section")));
  const value = parseJson(data.get("value"));
  if (section?.kind !== "setting" || !value) return { ok: false, message: "Nothing to save." };
  const res = finish(
    await adminRequest(`/settings/${section.key}`, { token, method: "POST", body: value }),
    "Could not save. Please try again.",
  );
  return res.ok ? { ok: true, message: "Saved. The website shows the change now." } : res;
}

export async function resetSetting(_prev: ContentActionState, data: FormData): Promise<ContentActionState> {
  const { token } = await requireAdmin();
  const section = getSection(String(data.get("section")));
  if (section?.kind !== "setting") return { ok: false, message: "Unknown section." };
  const res = finish(
    await adminRequest(`/settings/${section.key}/reset`, { token, method: "POST" }),
    "Could not restore the built-in content.",
  );
  return res.ok ? { ok: true, message: "Restored the built-in content." } : res;
}

// ---- Collections ---------------------------------------------------------------------

/** Create (no id) or update an item. */
export async function saveItem(_prev: ContentActionState, data: FormData): Promise<ContentActionState> {
  const { token } = await requireAdmin();
  const collection = collectionKey(data);
  const doc = parseJson(data.get("value"));
  const id = String(data.get("id") ?? "");
  if (!collection || !doc || (id && !ID.test(id))) return { ok: false, message: "Nothing to save." };
  const body = { data: doc, published: data.get("published") === "on" };
  const res = finish(
    await adminRequest<ContentItem>(id ? `/collections/${collection}/${id}` : `/collections/${collection}`, {
      token,
      method: "POST",
      body,
    }),
    "Could not save. Please try again.",
  );
  return res.ok ? { ok: true, id: res.data.id, message: body.published ? "Saved and live on the website." : "Saved as hidden (draft)." } : res;
}

export async function deleteItem(_prev: ContentActionState, data: FormData): Promise<ContentActionState> {
  const { token } = await requireAdmin();
  const collection = collectionKey(data);
  const id = String(data.get("id"));
  if (!collection || !ID.test(id)) return { ok: false, message: "Unknown item." };
  const res = finish(
    await adminRequest(`/collections/${collection}/${id}/delete`, { token, method: "POST" }),
    "Could not delete. Please try again.",
  );
  return res.ok ? { ok: true } : res;
}

/** Show or hide one item without opening it. */
export async function setItemPublished(_prev: ContentActionState, data: FormData): Promise<ContentActionState> {
  const { token } = await requireAdmin();
  const collection = collectionKey(data);
  const id = String(data.get("id"));
  if (!collection || !ID.test(id)) return { ok: false, message: "Unknown item." };
  const current = await adminRequest<ContentItem>(`/collections/${collection}/${id}`, { token });
  if (!current.ok) return finish(current, "Could not load the item.") as ContentActionState;
  const res = finish(
    await adminRequest(`/collections/${collection}/${id}`, {
      token,
      method: "POST",
      body: { data: current.data.data, published: data.get("published") === "true" },
    }),
    "Could not update. Please try again.",
  );
  return res.ok ? { ok: true } : res;
}

/** Move one item up or down (or to the top/bottom). */
export async function moveItem(_prev: ContentActionState, data: FormData): Promise<ContentActionState> {
  const { token } = await requireAdmin();
  const collection = collectionKey(data);
  const id = String(data.get("id"));
  const direction = String(data.get("direction"));
  if (!collection || !ID.test(id)) return { ok: false, message: "Unknown item." };
  const list = await adminRequest<ContentItem[]>(`/collections/${collection}`, { token });
  if (!list.ok) return finish(list, "Could not load the list.") as ContentActionState;
  const ids = list.data.map((i) => i.id);
  const from = ids.indexOf(id);
  if (from < 0) return { ok: false, message: "Unknown item." };
  const to =
    direction === "top" ? 0 : direction === "bottom" ? ids.length - 1 : direction === "up" ? from - 1 : from + 1;
  if (to < 0 || to >= ids.length || to === from) return { ok: true };
  ids.splice(to, 0, ...ids.splice(from, 1));
  const res = finish(
    await adminRequest(`/collections/${collection}/reorder`, { token, method: "POST", body: { ids } }),
    "Could not reorder. Please try again.",
  );
  return res.ok ? { ok: true } : res;
}

/** Copy the content built into the website into an empty collection, so it can be edited. */
export async function importBuiltIn(_prev: ContentActionState, data: FormData): Promise<ContentActionState> {
  const { token } = await requireAdmin();
  const collection = collectionKey(data);
  if (!collection || !getSection(collection)?.importable) return { ok: false, message: "Nothing to import." };
  const items = importable(collection).map((doc) => ({ data: doc, published: true }));
  if (!items.length) return { ok: false, message: "Nothing to import." };
  const res = finish(
    await adminRequest<ContentItem[]>(`/collections/${collection}/import`, { token, method: "POST", body: { items } }),
    "Could not import. Please try again.",
  );
  return res.ok ? { ok: true, message: `Imported ${res.data.length} items. You can edit them now.` } : res;
}

// ---- Media library -------------------------------------------------------------------

const MAX_BYTES = 4 * 1024 * 1024;

export async function uploadMedia(_prev: ContentActionState, data: FormData): Promise<ContentActionState> {
  const { token } = await requireAdmin();
  const files = data.getAll("file").filter((f): f is File => f instanceof File && f.size > 0);
  if (!files.length) return { ok: false, message: "Choose at least one picture." };
  const tooBig = files.find((f) => f.size > MAX_BYTES);
  if (tooBig) return { ok: false, message: `${tooBig.name} is larger than 4 MB. Please make it smaller first.` };

  let lastId = "";
  for (const file of files.slice(0, 12)) {
    const body = new FormData();
    body.set("file", file, file.name);
    body.set("alt", String(data.get("alt") ?? "").slice(0, 300));
    const res = await adminRequest<MediaAsset>("/media", { token, method: "POST", body });
    if (!res.ok) {
      if (res.reason === "unauthorized") redirect("/admin/login?reason=expired");
      return { ok: false, message: `${file.name}: ${res.message ?? "upload failed."}` };
    }
    lastId = res.data.id;
  }
  revalidatePath("/admin", "layout");
  return { ok: true, id: lastId, message: files.length > 1 ? `Uploaded ${Math.min(files.length, 12)} pictures.` : "Uploaded." };
}

export async function updateMediaAlt(_prev: ContentActionState, data: FormData): Promise<ContentActionState> {
  const { token } = await requireAdmin();
  const id = String(data.get("id"));
  if (!ID.test(id)) return { ok: false, message: "Unknown picture." };
  const res = await adminRequest(`/media/${id}`, { token, method: "POST", body: { alt: String(data.get("alt") ?? "") } });
  if (!res.ok) {
    if (res.reason === "unauthorized") redirect("/admin/login?reason=expired");
    return { ok: false, message: res.message ?? "Could not save." };
  }
  revalidatePath("/admin", "layout");
  return { ok: true, message: "Saved." };
}

export async function deleteMedia(_prev: ContentActionState, data: FormData): Promise<ContentActionState> {
  const { token } = await requireAdmin();
  const id = String(data.get("id"));
  if (!ID.test(id)) return { ok: false, message: "Unknown picture." };
  const force = data.get("force") === "true";
  const res = finish(
    await adminRequest(`/media/${id}/delete${force ? "?force=true" : ""}`, { token, method: "POST" }),
    "Could not delete. Please try again.",
  );
  return res.ok ? { ok: true } : res;
}
