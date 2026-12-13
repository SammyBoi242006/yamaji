import type { KanaInputMode } from "./smart.ts";

type Converter = (value: string) => string;

export function convertRomaji(raw: string, convert: Converter, final = false) {
  // A final n can still become na, ni, etc. Leave it open while the learner is typing.
  const openN = !final && /(?<!n)n$/i.test(raw);
  return openN ? convert(raw.slice(0, -1)) + raw.slice(-1) : convert(raw);
}

export function completeKana(value: string) {
  return /[\p{Script=Hiragana}\p{Script=Katakana}]/u.test(value) && !/[a-z]/i.test(value);
}

export function allowsRomaji(policy: "hiragana" | "katakana" | "either" | undefined, mode: KanaInputMode) {
  return mode === "native" || mode !== "kana-keys" && (policy === "either" ||
    (policy === "hiragana" && mode === "romaji-hiragana") || (policy === "katakana" && mode === "romaji-katakana"));
}
