import { apiRequest } from "./api";
import { queryOptions } from "@tanstack/react-query";
import { levels } from "./study";
import type { Entry, Level, PracticeSubject } from "./study";

export type LibrarySubject = PracticeSubject;
export type Scope = Level | "All";
export type LibraryItem = Entry & { on?: string; kun?: string; strokes?: number; frequency?: number; linkedKanji?: string[]; tags?: string[]; formation?: string; notes?: string };
export type Shelf = { kind: LibrarySubject; scope: Scope };
export type Deck = Shelf & { items: LibraryItem[]; initial: number; offset: number; total: number; query: string };
export const pageSize = 48;
type LeveledSubject = Exclude<LibrarySubject, "Radicals">;
type LevelCount = { subject: LeveledSubject; level: Level; total: number };

// Counts from the all-level dataset migration, used until the API returns live totals.
const libraryCountSnapshot = {
  Kanji: { N5: 84, N4: 169, N3: 387, N2: 398, N1: 1642 },
  Vocabulary: { N5: 674, N4: 630, N3: 1659, N2: 1778, N1: 3070 },
  Grammar: { N5: 81, N4: 98, N3: 101, N2: 123, N1: 123 },
  Radicals: 214,
} satisfies Record<LeveledSubject, Record<Level, number>> & { Radicals: number };

export function libraryCount({ kind, scope }: Shelf, counts?: LevelCount[]) {
  if (kind === "Radicals") return libraryCountSnapshot.Radicals;
  const selectedLevels: readonly Level[] = scope === "All" ? levels : [scope];
  return selectedLevels.reduce<number>((total, level) => total + (counts
    ? counts.find(row => row.subject === kind && row.level === level)?.total ?? 0
    : libraryCountSnapshot[kind][level]), 0);
}

type Word = { id: string; word: string; reading: string; level: Level; meanings: { language: string; meaning: string }[] };
export type KanjiReading = { reading: string; reading_type: string; position: number };
export function formatKanjiReadings(readings: KanjiReading[]) {
  const ordered = [...readings].sort((a, b) => a.position - b.position);
  return [["on", "On’yomi"], ["kun", "Kun’yomi"]].flatMap(([type, label]) => {
    const values = ordered.filter(r => r.reading_type === type).map(r => r.reading);
    return values.length ? [label + "  " + values.join("、")] : [];
  }).join("\n");
}
type Character = { character: string; level: Level; strokes: number; frequency_rank?: number; meanings: Word["meanings"]; readings: { reading: string; reading_type: string; position: number }[] };
type Pattern = { id: string; pattern: string; level: Level; meaning: string; romaji: string; tags?: string[]; formation?: string; notes?: string; sentences?: { sentence?: { japanese: string; english: string } }[] };
type Radical = { character: string; radical_number: number; kanji?: { kanji?: { character: string; level: Level } }[] };
type Page = { data: (Word | Character | Pattern | Radical)[]; pagination: { total: number; hasMore: boolean } };
const meaning = (values: Word["meanings"]) => values.filter(m => m.language === "en").map(m => m.meaning).join(", ");
export function wordEntry(word: Word): LibraryItem {
  return { id: word.id, term: word.word, reading: word.reading, level: word.level, subject: "Vocabulary", meaning: meaning(word.meanings), example: "", translation: "" };
}
function entry(record: Page["data"][number]): LibraryItem {
  if ("word" in record) return wordEntry(record);
  if ("pattern" in record) {
    const example = record.sentences?.[0]?.sentence;
    return { id: record.id, level: record.level, subject: "Grammar", term: record.pattern, meaning: record.meaning, reading: record.romaji || "", tags: record.tags, formation: record.formation, notes: record.notes, example: example?.japanese || "", translation: example?.english || "" };
  }
  if ("readings" in record) {
    const readings = [...record.readings].sort((a,b) => a.position - b.position);
    const ofType = (type: string) => readings.filter(r => r.reading_type === type).map(r => r.reading).join("、");
    return { id: "kanji:" + record.character, term: record.character, subject: "Kanji", level: record.level, strokes: record.strokes, frequency: record.frequency_rank, meaning: meaning(record.meanings), on: ofType("on"), kun: ofType("kun"), reading: readings.filter(r => r.reading_type === "on" || r.reading_type === "kun").map(r => r.reading).join("、"), example: "", translation: "" };
  }
  return { id: "radical:" + record.character, term: record.character, subject: "Kanji", level: record.kanji?.[0]?.kanji?.level || "N5", meaning: record.radical_number ? "Radical " + record.radical_number : "Radical", linkedKanji: record.kanji?.flatMap(link => link.kanji ? [link.kanji.character] : []) || [], reading: "", example: "", translation: "" };
}

export function grammarTitle(pattern: string) {
  const annotation = pattern.match(/（([a-zA-Z][^（）]*)）$/);
  const forms = (annotation ? pattern.slice(0, annotation.index) : pattern).split(/\s+\/\s+/);
  return { forms, qualifier: annotation?.[1] };
}

async function libraryPage({ kind, scope }: Shelf, signal: AbortSignal, offset: number, query: string, limit: number) {
  const params = new URLSearchParams({ offset: String(offset), limit: String(limit) });
  if (scope !== "All") params.set("level", scope);
  if (query.trim()) params.set("q", query.trim());
  const page = await apiRequest<Page>("/" + kind.toLowerCase() + "?" + params, undefined, { signal });
  return { items: page.data.map(entry), total: page.pagination.total };
}

export function collectionPage(shelf: Shelf, offset = 0, search = "") {
  return queryOptions({
    queryKey: ["library", "page", shelf.kind, shelf.scope, String(offset), search],
    queryFn: ({ signal }) => libraryPage(shelf, signal, offset, search, pageSize),
  });
}

export function levelCounts() {
  return queryOptions({
    queryKey: ["library", "counts"],
    queryFn: async ({ signal }) => {
      const result = await apiRequest<{ data: LevelCount[] }>("/library/counts", undefined, { signal });
      return result.data;
    },
  });
}

export function kanjiIndex(scope: Level) {
  return queryOptions({
    queryKey: ["library", "kanji-index", scope],
    queryFn: async ({ signal }) => {
      const shelf = { kind: "Kanji", scope } as const;
      const { items, total } = await libraryPage(shelf, signal, 0, "", 100);
      for (let offset = 100; offset < total; offset += 400) {
        const requests = [];
        for (let start = offset; start < Math.min(total, offset + 400); start += 100) {
          requests.push(libraryPage(shelf, signal, start, "", 100));
        }
        for (const page of await Promise.all(requests)) items.push(...page.items);
      }
      if (!items.length || new Set(items.map(item => item.term)).size !== total) throw new Error("Could not load the full kanji level.");
      return items.sort((a, b) => (a.frequency ?? Infinity) - (b.frequency ?? Infinity) || (a.strokes ?? 0) - (b.strokes ?? 0));
    },
  });
}

export function grammarIndex(scope: Scope) {
  return queryOptions({
    queryKey: ["library", "grammar-index", scope],
    queryFn: async ({ signal }) => {
      const shelf = { kind: "Grammar", scope } as const;
      const first = await libraryPage(shelf, signal, 0, "", 100);
      const rest = await Promise.all(Array.from({ length: Math.max(0, Math.ceil(first.total / 100) - 1) },
        (_, i) => libraryPage(shelf, signal, (i + 1) * 100, "", 100)));
      return { items: first.items.concat(...rest.map(page => page.items)), total: first.total };
    },
  });
}
export async function relatedWords(character: string, signal: AbortSignal) {
  const result = await apiRequest<{ data: Word[] }>("/kanji/" + encodeURIComponent(character) + "/vocabulary", undefined, { signal });
  return result.data.map(wordEntry);
}
