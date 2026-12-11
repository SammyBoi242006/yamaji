import type { JapaneseAudio } from "../../supabase/functions/_shared/smart";

export type RemoteAudio = Extract<JapaneseAudio, { source: "recorded" | "generated" }>;
export const cachePolicy = { totalBytes: 24 * 1024 * 1024, itemBytes: 4 * 1024 * 1024, ttl: 30 * 86400_000 };
export type CacheEntry = { key: string; bytes: number; modified: number };
export function cacheKey(source: RemoteAudio) {
  if (!/^[\w.-]{1,90}$/.test(source.id) || !Number.isSafeInteger(source.version) || source.version < 1 ||
    !/^https:\/\//i.test(source.uri) || !source.reviewed) return;
  const extension = /\.(m4a|mp3|wav|aac|ogg|webm|mp4)(?=[?#]|$)/i.exec(source.uri)?.[1]?.toLowerCase() ?? "m4a";
  return "clip-" + source.id + "-v" + source.version + "." + extension;
}
export function verifiedFile(file: { bytes: number; md5?: string | null }, source: RemoteAudio) {
  return file.bytes > 0 && file.bytes <= cachePolicy.itemBytes &&
    (source.bytes === undefined || file.bytes === source.bytes) &&
    (!source.md5 || file.md5?.toLowerCase() === source.md5.toLowerCase());
}
export function planEvictions(entries: CacheEntry[], now: number, incoming: number, pinned: ReadonlySet<string>, max = cachePolicy.totalBytes) {
  let total = entries.reduce((sum, item) => sum + item.bytes, 0) + incoming;
  const remove: string[] = [];
  for (const item of [...entries].sort((a, b) => a.modified - b.modified)) {
    if (!pinned.has(item.key) && (now - item.modified > cachePolicy.ttl || total > max)) {
      total -= item.bytes;
      remove.push(item.key);
    }
  }
  return { remove, fits: total <= max };
}

export function createDownloadQueue<T>() {
  const flights = new Map<string, Promise<T>>();
  return (key: string, run: () => Promise<T>) => {
    const existing = flights.get(key);
    if (existing) return existing;
    const promise = Promise.resolve().then(run).finally(() => flights.delete(key));
    flights.set(key, promise);
    return promise;
  };
}
