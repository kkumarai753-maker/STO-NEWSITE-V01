"use server";

/**
 * Likes and views of reels, counted by the backend. Called from the reels
 * player in the browser; rate-limited per visitor so counts can't be pumped.
 */
import { headers } from "next/headers";
import { clientKeyFromHeaders, createRateLimiter } from "@/lib/server/rate-limit";

export type ReelStats = Record<string, { likes: number; views: number }>;

const likeLimiter = createRateLimiter({ limit: 40, windowMs: 10 * 60 * 1000 });
const viewLimiter = createRateLimiter({ limit: 150, windowMs: 10 * 60 * 1000 });
const ID = /^[\w-]{1,24}$/;

async function backend<T>(path: string, init?: { method: "POST"; body?: unknown }): Promise<T | null> {
  const baseUrl = process.env.BACKEND_API_URL?.replace(/\/$/, "");
  if (!baseUrl) return null;
  try {
    const res = await fetch(`${baseUrl}/api/v1${path}`, {
      method: init?.method ?? "GET",
      headers: { "X-API-Key": process.env.BACKEND_API_KEY ?? "", "Content-Type": "application/json" },
      body: init?.body === undefined ? undefined : JSON.stringify(init.body),
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
    });
    return res.ok ? ((await res.json()) as T) : null;
  } catch {
    return null;
  }
}

export async function getReelStats(): Promise<ReelStats> {
  return (await backend<ReelStats>("/content/reels/stats")) ?? {};
}

export async function likeReel(id: string, liked: boolean): Promise<{ likes: number } | null> {
  if (!ID.test(id)) return null;
  if (!likeLimiter(clientKeyFromHeaders(await headers())).allowed) return null;
  return backend<{ likes: number }>(`/content/reels/${id}/like`, { method: "POST", body: { delta: liked ? 1 : -1 } });
}

export async function viewReel(id: string): Promise<void> {
  if (!ID.test(id)) return;
  if (!viewLimiter(clientKeyFromHeaders(await headers())).allowed) return;
  await backend(`/content/reels/${id}/view`, { method: "POST" });
}
