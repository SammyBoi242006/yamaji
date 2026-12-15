import assert from "node:assert/strict";
import { grade, makeLearningDeck, type LearningMaterial } from "./learningDeck.ts";
import { mockSubjects, type LearningLevel } from "../../_shared/learning.ts";

Deno.test("validates choice IDs, accepts equivalent kana, and scores ordering by position", () => {
  const choice = { format: "choice", options: ["school", "station"], correct: "0", explanation: "学校 means school." } as const;
  assert.equal(grade({ ...choice, options: [...choice.options] }, "01"), null);
  assert.equal(grade({ ...choice, options: [...choice.options] }, "1")?.correct, false);
  assert.equal(grade({ ...choice, options: [...choice.options] }, null)?.choice, "");

  const kana = { format: "kana" as const, accepted: ["たべる", "くう"], answer: "たべる / くう", explanation: "Both are kun readings." };
  assert.equal(grade(kana, " ﾀﾍﾞﾙ ")?.correct, true);
  assert.equal(grade(kana, "食べる")?.correct, false);
  assert.equal(grade(kana, ["0"]), null);

  const order = { format: "order" as const, options: ["食べました", "朝ごはん", "を"], correct: ["1", "2", "0"], explanation: "を marks the object." };
  assert.equal(grade(order, ["1", "2", "0"])?.correct, true);
  assert.equal(grade(order, ["1", "0", "2"])?.correct, false);
  assert.equal(grade(order, ["1", "2"])?.correct, false);
  assert.equal(grade(order, ["1", "2", "2"]), null);
});

function material(level: LearningLevel): LearningMaterial[] {
  return (["Kanji", "Vocabulary", "Grammar"] as const).flatMap(subject => Array.from({ length: 10 }, (_, i) => ({
    subject, level, item_key: `${subject}:${i}`, term: `${subject} ${i}`, reading: "ことば",
    glosses: [`gloss-${i}`], on_readings: ["オン"], kun_readings: ["くん"], formation: "Form",
  })));
}

Deno.test("mock layout is complete at all levels and exact missed formats are picked first", () => {
  for (const level of ["N5", "N4", "N3", "N2", "N1"] as const) {
    const plan = { mode: "mock", subjects: mockSubjects, levels: [level], count: 20 } as const;
    const deck = makeLearningDeck(plan, material(level));
    assert(deck);
    assert.equal(deck.questions.length, 20);
    assert(deck.questions.slice(0, 8).every(q => q.section === "Kanji and vocabulary"));
    assert(deck.questions.slice(8, 16).every(q => q.section === "Grammar"));
    assert(deck.questions.slice(16).every(q => q.section === "Reading" && q.passage));
    assert(deck.questions.some(q => q.format === "kana"));
    assert(deck.questions.some(q => q.format === "order"));
    assert(deck.questions.every(q => !Object.hasOwn(q, "answer") && !Object.hasOwn(q, "explanation")));
  }

  const focus = [{ itemKey: "Kanji:5", type: "kanjiReading" }, { itemKey: "Kanji:5", type: "kanjiMeaning" }] as const;
  const deck = makeLearningDeck({ mode: "focus", subjects: ["Kanji"], levels: ["N5"], count: 5, focus }, material("N5"));
  assert(deck);
  assert.deepEqual(deck.questions.slice(0, 2).map(({ itemKey, type }) => ({ itemKey, type })), focus);
});

Deno.test("custom quizzes cover selected subjects and keep passage practice separate", () => {
  const materials = material("N5");
  const base = { mode: "practice", levels: ["N5"], count: 10 } as const;
  const kanji = makeLearningDeck({ ...base, subjects: ["Kanji"] }, materials);
  assert.equal(kanji?.questions.length, 10);
  assert(kanji?.questions.every(q => q.subject === "Kanji"));
  const subjects = ["Kanji", "Grammar", "Vocabulary", "Radicals"] as const;
  const mixed = makeLearningDeck({ ...base, subjects }, [...materials,
    ...materials.filter(row => row.subject === "Kanji").map(row => ({
      ...row, subject: "Radicals" as const, item_key: "radical:" + row.item_key,
    })),
  ]);
  assert.equal(mixed?.questions.length, 10);
  assert.deepEqual(new Set(mixed?.questions.map(q => q.subject)), new Set(subjects));
  const passages = makeLearningDeck({ ...base, subjects: ["Reading"], count: 4 }, []);
  assert.equal(passages?.questions.length, 4);
  assert(passages?.questions.every(q => q.passage && q.format === "choice"));
});
