import { toHiragana, toKatakana } from "wanakana";
import type { KanaInputMode } from "../../supabase/functions/_shared/smart";
import { completeKana, convertRomaji } from "../../supabase/functions/_shared/kanaInput";

export function kanaPreview(raw: string, mode: KanaInputMode) {
  return mode === "native" || mode === "kana-keys" ? raw : convertRomaji(raw, mode === "romaji-hiragana" ? toHiragana : toKatakana);
}

export function readyKana(raw: string, mode: KanaInputMode) {
  return mode === "native" || (mode === "kana-keys" ? completeKana(raw) : completeKana(convertRomaji(raw, mode === "romaji-hiragana" ? toHiragana : toKatakana, true)));
}
