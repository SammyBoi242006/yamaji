import assert from "node:assert/strict";
import { courseById } from "./catalog.ts";
import { evaluate } from "../smart/evaluation.ts";
import { nextQuestion } from "./progression.ts";
import { practiceProgress, presentLessonFeedback, presentTeachingBlock } from "./presentation.ts";
import { referenceLessons } from "./fixtures/lesson-player.ts";

Deno.test("the presentation adapter preserves the published inventory and original teaching index", () => {
  const course = courseById("japanese-foundations")!;
  assert.equal(course.chapters.flatMap(item => item.lessons).length, 39);
  const lesson = course.chapters[0].lessons[0];
  const block = presentTeachingBlock(lesson.id, lesson.blocks[1]);
  assert.equal(block.kind, "kana");
  if (block.kind !== "kana") throw new Error("Expected a kana block.");
  assert.equal(block.characters.length, 46);
  assert.deepEqual(block.characters.slice(0, 5).map(entry => entry.reading), ["a", "i", "u", "e", "o"]);
  assert.equal(block.characters.find(entry => entry.glyph === "つ")?.reading, "tsu");
  assert.equal(lesson.blocks[1].kind, "table");
});

Deno.test("optional audio and adaptive remediation leave the core denominator stable", () => {
  const bank = referenceLessons.kana.questions;
  const core = bank.filter(item => item.role !== "repair" && !item.question.audioExercise?.optional);
  const repair = bank.find(item => item.role === "repair")!;
  const first = core[0];
  assert.equal(nextQuestion(bank, new Set([first.question.template]), new Set([first.objective]), "lesson"), repair);
  assert.deepEqual(practiceProgress(bank, [first, repair, first], repair), { completed: 1, total: core.length, reinforcement: true });
});

Deno.test("three reference sequences use existing evidence and evaluation contracts", () => {
  for (const lesson of Object.values(referenceLessons)) {
    assert.ok(lesson.blocks.length > 1);
    assert.equal(lesson.assessment.length, 2);
  }
  const bank = referenceLessons.object.questions;
  const production = bank.find(item => item.question.responseStyle === "japanese-sentence" && item.role === "apply")!;
  assert.equal(evaluate(production, "わたしは毎朝水を飲みます", "answer", 0, false)?.feedback.match, "japanese_variant");
  assert.equal(evaluate(production, "I drink water every morning", "answer", 0, false)?.feedback.match, "meaning_only");
  const blank = bank.find(item => item.hints.length === 3)!;
  const assisted = evaluate(blank, "を", "answer", 3, false)!;
  assert.equal(assisted.feedback.status, "correct");
  assert.ok(assisted.evidence.every(item => !item.independent));
  assert.equal(evaluate(blank, "に", "answer", 0, false)?.feedback.status, "incorrect");
  const ordered = bank.filter(item => item.question.input === "order");
  assert.equal(ordered.length, 2);
  for (const item of ordered) {
    if (item.policy.format !== "order") throw new Error("Expected the order policy.");
    const grade = evaluate(item, item.policy.correct, "answer", 0, false)!;
    assert.equal(grade.feedback.status, "correct");
    if (item.presentation) assert.equal(presentLessonFeedback(item, grade.feedback)?.expected, "水 → Water\nパン → Bread\nお茶 → Tea");
  }
  const meaning = referenceLessons.everyday.questions.find(item => item.question.context && item.question.input === "text")!;
  assert.equal(evaluate(meaning, "tea", "answer", 0, false)?.feedback.match, "contextual_equivalent");
});
