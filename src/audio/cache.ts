import { Directory, File, Paths } from "expo-file-system";
import { Platform } from "react-native";
import { cacheKey, cachePolicy, createDownloadQueue, planEvictions, verifiedFile, type RemoteAudio } from "./cachePolicy";

const once = createDownloadQueue<string>();
const pins = new Map<string, number>();
let commits = Promise.resolve();
let counter = 0;
let swept = false;
const directory = () => new Directory(Paths.cache, "yamaji-reviewed-audio-v2");
const pinned = () => new Set([...pins].filter(([, count]) => count > 0).map(([name]) => name));

function usable(file: File, source: RemoteAudio) {
  return file.exists && verifiedFile({ bytes: file.size, md5: source.md5 ? file.md5 : undefined }, source) &&
    Date.now() - (file.modificationTime ?? 0) <= cachePolicy.ttl;
}

export function cachedAudio(source: RemoteAudio) {
  const key = cacheKey(source);
  if (!key || Platform.OS === "web") return;
  try {
    const file = new File(directory(), key);
    if (usable(file, source)) return file.uri;
  } catch { /* An unavailable filesystem does not prevent streaming. */ }
}

export function keepCachedAudio(source: RemoteAudio) {
  const key = cacheKey(source);
  if (!key) return () => {};
  pins.set(key, (pins.get(key) ?? 0) + 1);
  return () => {
    const count = (pins.get(key) ?? 1) - 1;
    if (count > 0) pins.set(key, count);
    else pins.delete(key);
  };
}

export async function prepareCachedAudio(source: RemoteAudio, download = true): Promise<string> {
  const existing = cachedAudio(source);
  if (existing) return existing;
  const key = cacheKey(source);
  if (!key || !source.offline || !download || Platform.OS === "web" || (source.bytes ?? 0) > cachePolicy.itemBytes) return source.uri;
  return once(key, async () => {
    const folder = directory();
    let temporary: File | undefined;
    let temporaryName: string | undefined;
    try {
      folder.create({ idempotent: true, intermediates: true });
      if (!swept) {
        for (const file of folder.list()) {
          if (file instanceof File && file.name.startsWith("pending-") && Date.now() - (file.modificationTime ?? 0) > 86400_000) file.delete();
        }
        swept = true;
      }
      temporaryName = "pending-" + Date.now() + "-" + ++counter;
      temporary = new File(folder, temporaryName);
      const downloadFile = await File.downloadFileAsync(source.uri, temporary);
      if (!verifiedFile({ bytes: downloadFile.size, md5: source.md5 ? downloadFile.md5 : undefined }, source)) throw new Error("Audio integrity check failed.");
      const commit = commits.then(() => {
        const final = new File(folder, key);
        if (usable(final, source)) return final.uri;
        const listed = folder.list().filter((file): file is File => file instanceof File && file.name.startsWith("clip-"));
        const keep = pinned();
        const plan = planEvictions(listed.filter(file => file.name !== key).map(file => ({
          key: file.name, bytes: file.size, modified: file.modificationTime ?? 0,
        })), Date.now(), downloadFile.size, keep);
        if (!plan.fits) return source.uri;
        for (const name of plan.remove) new File(folder, name).delete();
        if (final.exists) final.delete();
        downloadFile.move(final);
        return final.uri;
      });
      commits = commit.then(() => {}, () => {});
      return await commit;
    } catch (error) {
      if (error instanceof Error && error.message === "Audio integrity check failed.") throw error;
      return source.uri;
    } finally {
      try {
        if (temporaryName) {
          const pending = new File(folder, temporaryName);
          if (pending.exists) pending.delete();
        }
      } catch {}
    }
  });
}
