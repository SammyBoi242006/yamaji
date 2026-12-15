import type { Journal } from "./Journal";
import { status } from "./kana";
import progressIndex from "./progressIndex.json";
import radicals from "./radicals.json";
import { entries, practiceSubjects, type Level } from "./study";

export function levelTotals(level: Level, journal: Journal, learner: string) {
  const index = progressIndex[level];
  const ids = new Set(journal.learned);
  const now = Date.now();
  const kanji = journal.kana[learner + ":Kanji:" + level]?.cards;
  const cards = journal.kana[learner + ":Radicals"]?.cards;
  const learned = {
    Kanji: new Set(index.Kanji.filter(g => ids.has("kanji:" + g) || status(kanji?.[g], now) === "Learned")),
    Vocabulary: new Set(index.Vocabulary.filter(id => ids.has(id))),
    Grammar: new Set(index.Grammar.filter(id => ids.has(id))),
    Radicals: new Set(radicals.filter(r => index.Radicals.includes(r.number) &&
      (status(cards?.[r.term], now) === "Learned" || ids.has("radical:" + r.term) || ids.has("radical:" + r.number)))),
  };
  for (const entry of entries) {
    if (entry.level === level && ids.has(entry.id)) learned[entry.subject].add(entry.subject === "Kanji" ? entry.term : entry.id);
  }
  return practiceSubjects.map(kind => ({ kind, total: index[kind].length, count: learned[kind].size }));
}
