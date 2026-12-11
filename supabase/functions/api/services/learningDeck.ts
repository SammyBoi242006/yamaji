import { mockSections, type ExerciseType, type FocusItem, type GradedAnswer, type LearningLevel, type LearningQuestion, type LearningRequest, type LearningSubject } from "../../_shared/learning.ts";
import { cloze, passages, sentenceOrder } from "./learningContent.ts";

export type LearningMaterial = {
  subject: Exclude<LearningSubject, "Reading">;
  level: LearningLevel;
  item_key: string;
  term: string;
  reading: string;
  glosses: string[];
  on_readings: string[];
  kun_readings: string[];
  formation: string | null;
};
export type Check = { explanation: string } & (
  | { format: "choice"; options: string[]; correct: string }
  | { format: "order"; options: string[]; correct: string[]; alternatives?: string[][] }
  | { format: "kana"; accepted: string[]; answer: string }
);
type Candidate = { question: LearningQuestion; check: Check };
type Prompt = Omit<Extract<LearningQuestion, { format: "kana" }>, "format">;

function shuffle<T>(items: T[]): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

const optionsOf = (texts: string[]) => texts.map((text, i) => ({ id: String(i), text }));
const cleanKana = (s: string) => s.normalize("NFKC").replace(/[.\s・\-]/g, "")
  .replace(/[ァ-ヶ]/g, kana => String.fromCharCode(kana.charCodeAt(0) - 0x60));
const unique = (values: string[]) => [...new Set(values)];
const asWord = (row: LearningMaterial) => row.reading && row.reading !== row.term ? `${row.term}（${row.reading}）` : row.term;
const glossKey = (text: string) => text.toLowerCase().replace(/[^a-z0-9 ]/g, " ").replace(/^to /, "").replace(/\s+/g, " ").trim();
function glossOverlap(a: string, b: string) {
  return !!(a && b) && (a === b || ` ${a} `.includes(` ${b} `) || ` ${b} `.includes(` ${a} `));
}
const label = (row: LearningMaterial, type: ExerciseType, prompt: string): Prompt => ({
  id: "", itemKey: row.item_key, subject: row.subject, level: row.level, term: row.term, type, prompt,
});

function choose(question: Prompt, answer: string, alternatives: string[], explanation: string): Candidate[] {
  const wrong = shuffle(unique(alternatives.filter(value => value && value !== answer))).slice(0, 3);
  if (!answer || wrong.length < 3) return [];
  const options = shuffle([answer, ...wrong]);
  return [{ question: { ...question, format: "choice", options: optionsOf(options) }, check: {
    format: "choice", options, correct: String(options.indexOf(answer)), explanation,
  } }];
}

function catalogQuestions(material: LearningMaterial[]): Candidate[] {
  const bySubject = Map.groupBy(material, row => row.subject);
  const normalized = new Map(material.map(row => [row.item_key, row.glosses.map(glossKey)]));
  return material.flatMap((row): Candidate[] => {
    const meanings = row.glosses.map(gloss => gloss.trim()).filter(Boolean);
    const meaning = meanings[0];
    const aliases = normalized.get(row.item_key) ?? [];
    const peers = (bySubject.get(row.subject) ?? []).filter(peer => peer.item_key !== row.item_key &&
      peer.term !== row.term && !(normalized.get(peer.item_key) ?? []).some(gloss => aliases.some(alias => glossOverlap(alias, gloss))));
    const meaningsOfPeers = peers.map(peer => peer.glosses[0]?.trim()).filter(Boolean);
    if (row.subject === "Kanji") {
      const candidates = choose(label(row, "kanjiMeaning", `What does ${row.term} mean?`), meaning, meaningsOfPeers, `${row.term} can mean ${meanings.slice(0, 3).join(", ")}.`);
      const useKun = row.kun_readings.length > 0;
      const readings = unique((useKun ? row.kun_readings : row.on_readings).map(cleanKana).filter(Boolean));
      const readingType = useKun ? "kun’yomi" : "on’yomi";
      if (readings.length) candidates.push({
        question: { ...label(row, "kanjiReading", `Type a ${readingType} reading of ${row.term} in kana.`), format: "kana" },
        check: { format: "kana", accepted: readings, answer: readings.join(" / "), explanation: `Accepted ${readingType} readings for ${row.term} include ${readings.join("、")}. Include any okurigana.` },
      });
      return candidates;
    }
    if (row.subject === "Vocabulary") return [
      ...choose(label(row, "vocabulary", `What does ${asWord(row)} mean?`), meaning, meaningsOfPeers, `${asWord(row)} can mean ${meanings.slice(0, 3).join(", ")}.`),
      ...choose(label(row, "reverseVocabulary", `Which Japanese word means “${meaning}”?`), meaning ? asWord(row) : "", peers.filter(peer => peer.glosses.length).map(asWord), `${asWord(row)} is the catalog entry for “${meaning}”.`),
    ];
    if (row.subject === "Grammar") {
      const explanation = `${row.term} expresses ${meaning}.${row.formation ? ` Formation: ${row.formation}` : ""}`;
      return meaning ? choose(label(row, "grammar", `Which pattern expresses “${meaning}”?`), row.term, peers.map(peer => peer.term), explanation) : [];
    }
    return choose(label(row, "radical", `What is the primary radical of ${row.term}?`), meaning, meaningsOfPeers, `${row.term} is indexed under the radical ${meaning}.`);
  });
}

function authoredQuestions(levels: readonly LearningLevel[]): Candidate[] {
  const authored = (id: string, level: LearningLevel, subject: LearningSubject, type: ExerciseType, term: string, prompt: string): Prompt => (
    { id: "", itemKey: `${type}:${id}`, level, subject, type, term, prompt }
  );
  return [
    ...cloze.filter(([, level]) => levels.includes(level)).flatMap(([id, level, sentence, options, explanation]) =>
      choose(authored(id, level, "Grammar", "fillBlank", sentence, sentence), options[0], options.slice(1), explanation)),
    ...sentenceOrder.filter(([, level]) => levels.includes(level)).map(([id, level, translation, chunks, explanation]): Candidate => {
      let options = shuffle(chunks);
      if (options.every((chunk, i) => chunk === chunks[i])) options = [...options.slice(1), options[0]];
      return {
        question: { ...authored(id, level, "Grammar", "sentenceOrder", translation, `Arrange the parts to say “${translation}”`), format: "order", options: optionsOf(options) },
        check: { format: "order", options, correct: chunks.map(chunk => String(options.indexOf(chunk))), explanation },
      };
    }),
    ...passages.filter(passage => levels.includes(passage.level)).flatMap(passage =>
      passage.questions.flatMap(([prompt, options, explanation], i) => choose({
        ...authored(`${passage.id}:${i}`, passage.level, "Reading", "reading", passage.title, prompt), passage: passage.text,
      }, options[0], options.slice(1), explanation))),
  ];
}

const keyOf = (question: FocusItem) => `${question.type}:${question.itemKey}`;

function mix<T>(groups: T[][]) {
  const items: T[] = [];
  const ordered = shuffle(groups);
  const longest = Math.max(0, ...ordered.map(group => group.length));
  for (let i = 0; i < longest; i++) for (const group of ordered) if (i < group.length) items.push(group[i]);
  return items;
}

function select(candidates: Candidate[], count: number, focus: readonly FocusItem[] = []) {
  const bySubject = Map.groupBy(candidates, item => item.question.subject);
  const mixed = mix([...bySubject.values()].map(items => mix([...Map.groupBy(shuffle(items), item => item.question.type).values()])));
  const preferred = focus.flatMap(item => {
    const candidate = candidates.find(({ question }) => keyOf(question) === keyOf(item));
    return candidate ? [candidate] : [];
  });
  const distinct = new Map<string, Candidate>();
  const remaining: Candidate[] = [];
  const seen = new Set<string>();
  for (const candidate of [...preferred, ...mixed]) {
    const { question } = candidate;
    if (seen.has(keyOf(question))) continue;
    seen.add(keyOf(question));
    if (distinct.has(question.itemKey)) remaining.push(candidate);
    else distinct.set(question.itemKey, candidate);
  }
  // Keep the missed formats together at the beginning, including two formats for one entry.
  return [...new Set([...preferred, ...distinct.values(), ...remaining])].slice(0, count);
}

export function makeLearningDeck(plan: LearningRequest, material: LearningMaterial[]) {
  const candidates = [...authoredQuestions(plan.levels), ...catalogQuestions(material)]
    .filter(({ question }) => plan.subjects.includes(question.subject));
  let selected = select(candidates, plan.count, plan.focus);
  if (plan.mode === "mock") {
    function section(items: Candidate[], count: number) {
      // Keep the available exercise formats represented even when two formats share a catalog entry.
      const examples = [...Map.groupBy(shuffle(items), item => item.question.type).values()].map(group => group[0].question);
      return select(items, count, examples);
    }
    const groups = [
      section(candidates.filter(({ question }) => question.subject === "Kanji" || question.subject === "Vocabulary"), 8),
      section(candidates.filter(({ question }) => question.subject === "Grammar"), 8),
      section(candidates.filter(({ question }) => question.subject === "Reading"), 4),
    ];
    if (groups[0].length < 8 || groups[1].length < 8 || groups[2].length < 4) return null;
    selected = groups.flatMap((items, i) => items.map(({ question, check }) => ({ question: { ...question, section: mockSections[i] }, check })));
  }
  return { questions: selected.map(({ question }, i) => ({ ...question, id: String(i) })), checks: selected.map(({ check }) => check) };
}

export function grade(check: Check, selected: unknown): GradedAnswer | null {
  if (check.format === "kana") {
    if (selected !== null && (typeof selected !== "string" || selected.length > 100)) return null;
    const choice = selected?.trim() ?? "";
    return { choice, answer: check.answer, correct: check.accepted.includes(cleanKana(choice)), explanation: check.explanation };
  }
  const find = (id: string) => /^(0|[1-9]\d?)$/.test(id) ? check.options[Number(id)] : undefined;
  if (check.format === "choice") {
    if (selected !== null && (typeof selected !== "string" || find(selected) === undefined)) return null;
    return { choice: selected === null ? "" : find(selected)!, answer: find(check.correct)!, correct: selected === check.correct, explanation: check.explanation };
  }
  const order = selected ?? [];
  if (!Array.isArray(order) || order.length > check.options.length || new Set(order).size !== order.length ||
    order.some(id => typeof id !== "string" || find(id) === undefined)) return null;
  return {
    choice: order.map(find).join(""), answer: check.correct.map(find).join(""),
    correct: [check.correct, ...(check.alternatives ?? [])].some(sequence =>
      order.length === sequence.length && order.every((id, i) => id === sequence[i])), explanation: check.explanation,
  };
}
