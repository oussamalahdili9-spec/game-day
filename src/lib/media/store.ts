import { idbDelete, idbGet, idbGetAll, idbPut } from "@/lib/idb";
import type { QuestionMedia, QuestionSet } from "@/lib/types";
import { uid } from "@/lib/utils";

/** Pictures uploaded by teachers, stored as Blobs in IndexedDB. */
interface MediaRecord {
  id: string;
  blob: Blob;
  name: string;
  createdAt: number;
}

const urlCache = new Map<string, string>();

export async function saveMediaBlob(blob: Blob, name: string): Promise<string> {
  const id = uid("media");
  await idbPut("media", { id, blob, name, createdAt: Date.now() } satisfies MediaRecord);
  // Ask the browser to keep this data even when space runs low (best effort).
  try {
    await navigator.storage?.persist?.();
  } catch {
    /* not supported */
  }
  return id;
}

/** A stable object URL for an uploaded picture, or null if it's missing. */
export async function mediaObjectUrl(id: string): Promise<string | null> {
  const cached = urlCache.get(id);
  if (cached) return cached;
  const rec = await idbGet<MediaRecord>("media", id);
  if (!rec) return null;
  const url = URL.createObjectURL(rec.blob);
  urlCache.set(id, url);
  return url;
}

export function mediaUrlNow(media: QuestionMedia): string | null {
  if (media.kind !== "upload") return media.src;
  return urlCache.get(media.src) ?? null;
}

/**
 * Delete uploaded pictures that no saved set uses any more. Pictures added in the
 * last 10 minutes are kept, in case an editor (maybe in another tab) hasn't saved yet.
 */
export async function cleanUnusedMedia(sets: QuestionSet[]): Promise<void> {
  try {
    const used = new Set<string>();
    sets.forEach((s) => s.questions.forEach((q) => q.media?.kind === "upload" && used.add(q.media.src)));
    const cutoff = Date.now() - 10 * 60 * 1000;
    const records = await idbGetAll<MediaRecord>("media");
    await Promise.all(
      records
        .filter((r) => !used.has(r.id) && r.createdAt < cutoff)
        .map((r) => r.id)
        .map(async (k) => {
          await idbDelete("media", k);
          const url = urlCache.get(k);
          if (url) URL.revokeObjectURL(url);
          urlCache.delete(k);
        }),
    );
  } catch {
    /* cleanup is optional */
  }
}

export async function storageUsage(): Promise<{ usedMB: number; quotaMB: number } | null> {
  try {
    const est = await navigator.storage?.estimate?.();
    if (!est?.usage || !est.quota) return null;
    return { usedMB: est.usage / 1048576, quotaMB: est.quota / 1048576 };
  } catch {
    return null;
  }
}
