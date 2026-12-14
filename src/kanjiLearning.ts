import { toHiragana } from "wanakana";
import type { LibraryItem } from "./libraryData";
import type radicals from "./radicals.json";

export type Radical = typeof radicals[number];
export type StudyEntry = Pick<LibraryItem, "id" | "term" | "meaning" | "reading" | "on" | "kun" | "strokes"> &
  ({ level: LibraryItem["level"]; radical?: never } | { radical: Radical; level?: never });

export function radicalEntry(radical: Radical): StudyEntry {
  const { term, meaning, reading, number, paths } = radical;
  return { id: "radical:" + number, term, meaning, reading, strokes: paths.length, radical };
}

export function normalizeReading(input: string) {
  return toHiragana(input.trim().normalize("NFKC").toLowerCase().replace(/[.-]/g, ""));
}

export function prepareKanji(item: StudyEntry) {
  const readings = [...new Set(item.reading.split("、").map(normalizeReading).filter(Boolean))];
  const meanings = item.meaning.split(", ").map(s => s.trim().toLowerCase()).filter(Boolean);
  return { ...item, glyph: item.term, readings, meanings };
}
export type Kanji = ReturnType<typeof prepareKanji>;

export function alternatives(item: Kanji, pool: Kanji[], known: Set<string>, sound?: string, confusion?: string) {
  const distance = (k: Kanji) => k.glyph === confusion ? -1 :
    (known.has(k.glyph) ? 0 : 100) + Math.abs((item.strokes ?? 0) - (k.strokes ?? 0));
  const choices: Kanji[] = [];
  for (const k of [...pool].sort((a,b) => distance(a) - distance(b))) {
    if (k.glyph === item.glyph || (sound && k.readings.includes(sound))) continue;
    if ([item, ...choices].some(other => k.meanings.some(m => other.meanings.includes(m)))) continue;
    choices.push(k);
    if (choices.length === 3) break;
  }
  return choices;
}
