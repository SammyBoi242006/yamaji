import assert from "node:assert/strict";
import { optionalMediaKind } from "../../../_shared/course.ts";
import { evaluate } from "../smart/evaluation.ts";
import { reviewTarget } from "../smart/scheduling.ts";
import { audioPracticeFor, availability, courseById, referencesFor } from "./catalog.ts";
import { lessonGuide, validateCourse } from "./model.ts";
import { dictation } from "./multimodal.ts";
import { courseProgress, nextQuestion, permitted, summarize } from "./progression.ts";
import { activities } from "./service.ts";
import { presentActivity } from "../smart/session.ts";
import type { AssignmentRow } from "../smart/repository.ts";
import type { SmartPreferences } from "../../../_shared/smart.ts";

Deno.test("unit guide provides authored instruction without exposing assessment content", () => {
  const current = courseById("japanese-foundations")!;
  const lesson = current.chapters[0].lessons[0];
  const guide = lessonGuide(current, lesson.id)!;
  assert.equal(guide.title, lesson.title);
  assert.deepEqual(guide.blocks.map(block => block.kind), ["explanation", "example"]);
  assert.deepEqual(Object.keys(guide).sort(), ["blocks", "title"]);
  assert.equal(lessonGuide(current, "missing"), undefined);
});

const course = courseById("japanese-foundations", 1)!;
const writing = course.chapters[0];

Deno.test("optional media is skippable without changing the graded work or older lesson versions", () => {
  const previous = courseById(course.id, 2)!.chapters[0].lessons[0];
  const current = courseById(course.id)!.chapters[0].lessons[0];
  assert.deepEqual(current.blocks.slice(0, previous.blocks.length), previous.blocks);
  assert.deepEqual(current.blocks.slice(previous.blocks.length).map(optionalMediaKind), ["listening", "speaking"]);
  assert.equal(optionalMediaKind(previous.blocks[0]), undefined);
  assert.equal(optionalMediaKind(undefined), undefined);
  assert.deepEqual(current.objectives, previous.objectives);
  assert.deepEqual(current.questions, previous.questions);
  assert.deepEqual(current.assessment, previous.assessment);
});

Deno.test("writing chapter covers both alphabets, objective practice and different checkpoint prompts", () => {
  validateCourse(course);
  assert.equal(writing.lessons.length, 5);
  assert.equal(writing.lessons[0].blocks.find(item => item.kind === "table")?.rows.length, 10);
  assert.equal(writing.lessons[1].blocks.find(item => item.kind === "table")?.rows.length, 10);
  for (const lesson of writing.lessons) {
    const prompts = new Set(lesson.questions.map(item => item.question.prompt));
    assert(lesson.assessment.every(item => !prompts.has(item.question.prompt)));
  }
  assert.deepEqual(availability(true).filter(item => item.available).map(item => item.level), ["N5"]);
});

Deno.test("failed recall inserts remediation, then resumes application with no independent FSRS credit for repair", () => {
  const bank = writing.lessons[0].questions;
  const [recall, apply, repair] = bank;
  assert.equal(nextQuestion(bank, new Set(), new Set(), "lesson"), recall);
  assert.equal(nextQuestion(bank, new Set([recall.question.template]), new Set([recall.objective]), "lesson"), repair);
  assert.equal(nextQuestion(bank, new Set([recall.question.template, repair.question.template]), new Set([recall.objective]), "lesson"), apply);
  assert.equal(evaluate(apply, "ねこ", "answer", 0, false)?.feedback.status, "correct");
  assert.notEqual(evaluate(apply, "ネコ", "answer", 0, false)?.feedback.status, "correct");
  const correct = evaluate(apply, "ねこ", "answer", 0, false)!;
  assert.equal(reviewTarget(apply, correct, 0, false, false), "reading");
  assert.equal(reviewTarget(apply, correct, 0, true, false), undefined);
  const grades = [{ question: recall, correct: false }, { question: repair, correct: true }, { question: apply, correct: true }];
  assert(summarize(grades, writing.lessons[0].objectives, "lesson").passed);
});

Deno.test("chapter gates do not confuse partial instruction, challenge, or completion", () => {
  const empty = courseProgress(course, false, [], 0);
  assert.equal(empty.next, "hiragana");
  assert.equal(permitted(course, empty, "katakana"), undefined);
  assert.equal(permitted(course, empty, "checkpoint:writing"), undefined);
  assert(permitted(course, empty, "challenge:writing"));
  const first = writing.lessons[0];
  const completed = summarize(first.questions.slice(0, 2).map(question => ({ question, correct: true })), first.objectives, "lesson");
  const progress = courseProgress(course, true, [{ target: first.id, kind: "lesson", result: completed }], 1);
  assert.equal(progress.next, "katakana");
  const objectives = writing.lessons.flatMap(lesson => lesson.objectives);
  const test = writing.lessons.flatMap(lesson => lesson.assessment).map(question => ({ question, correct: question.objective !== first.objectives[0].id }));
  const error = summarize(test, objectives, "challenge");
  assert.equal(error.accuracy, 80);
  assert(!error.passed);
  const passed = summarize(test.map(answer => ({ ...answer, correct: true })), objectives, "challenge");
  const bypass = courseProgress(course, true, [{ target: "challenge:writing", kind: "challenge", result: passed }], 0);
  assert.equal(bypass.lessons.hiragana, "skipped_by_assessment");
  assert.deepEqual(bypass.chapters, ["writing"]);
  assert.equal(permitted(course, bypass, "final"), undefined);
});

const preview = courseById(course.id, 4)!;
const expanded = preview.chapters[0];

Deno.test("the draft covers 46 basic kana per script and stays behind the preview setting", () => {
  assert.equal(courseById(course.id)?.version, 3);
  assert.equal(courseById(course.id, undefined, true)?.version, 5);
  assert.equal(expanded.lessons.length + 1, 18);
  for (const [group, expected] of [
    ["Hiragana", "あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめもやゆよらりるれろわをん"],
    ["Katakana", "アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワヲン"],
  ]) {
    const firstFive = expanded.lessons.filter(lesson => lesson.group === group).slice(0, 5);
    const glyphs = firstFive.flatMap(lesson => lesson.blocks.flatMap(block => block.kind === "kana" ? block.characters.map(item => item.glyph) : []));
    assert.equal(glyphs.join(""), expected);
  }
  const catalogue = preview.chapters.flatMap(chapter => chapter.lessons).flatMap(lesson => referencesFor(preview.id, lesson.id, preview.version));
  assert.equal(catalogue.length, 839);
  assert.equal(new Set(catalogue.map(ref => ref.kind + ":" + ref.ref)).size, 839);
  assert(referencesFor(preview.id, "hira-n-h", preview.version).some(ref => ref.reading === "ねこ"));
});

Deno.test("the expanded roadmap contains 126 authored entries and distinct exercise formats", () => {
  const full = courseById(course.id, 5)!;
  const chapters = full.chapters;
  const lessons = chapters.flatMap(chapter => chapter.lessons);
  assert.deepEqual(chapters.map(chapter => chapter.lessons.length + 1 + Number(chapter.id === "integrated")),
    [18, 10, 10, 10, 10, 10, 10, 10, 10, 10, 10, 8]);
  assert.equal(lessons.length + chapters.length + Number(full.completeEdition), 126);
  assert.equal(chapters.at(-1)?.checkpointTitle, "N5 practice assessment");
  assert.equal(full.finalTitle, "Final readiness assessment");
  const refs = lessons.flatMap(lesson => referencesFor(full.id, lesson.id, full.version));
  assert.equal(new Set(refs.map(ref => ref.kind + ":" + ref.ref)).size, 839);
  assert.equal(refs.length, 839);
  for (const chapter of chapters) {
    const checkpoint = activities(full, "checkpoint:" + chapter.id, "checkpoint", 0)!;
    assert.equal(new Set(checkpoint.bank.map(item => item.objective)).size, chapter.lessons.length);
    assert(chapter.lessons.every(lesson => lesson.blocks.length >= 4 && lesson.questions.some(item => item.role === "apply" && item.question.input !== "choice")));
    const items = chapter.lessons.flatMap(lesson => lesson.questions);
    assert(items.some(item => item.question.audioExercise?.optional), chapter.id);
  }
  const items = lessons.flatMap(lesson => [...lesson.questions, ...lesson.assessment]);
  const inputs = new Set(items.map(item => item.question.input));
  assert.deepEqual(inputs, new Set(["choice", "text", "order"]));
  const audioTypes = new Set(items.flatMap(item => item.question.audioExercise ? [item.question.audioExercise.kind] : []));
  assert.deepEqual(audioTypes, new Set(["audio-recognition", "listening", "dictation", "practical-listening", "dialogue-listening"]));
  const prompts = new Set(items.map(item => item.question.prompt));
  assert(full.final.every(item => !prompts.has(item.question.prompt)));
  const objectLesson = lessons.find(lesson => lesson.id === "routine-object")!;
  const production = objectLesson.questions.find(item => item.question.responseStyle && !item.question.audioExercise)!;
  assert.equal(evaluate(production, "まいあさ、みずをのみます。", "answer", 0, false)?.feedback.status, "correct");
  assert.equal(evaluate(production, "I drink water every morning.", "answer", 0, false)?.feedback.status, "partially_correct");
  assert.notEqual(evaluate(production, "まいあさ、みずがのみます。", "answer", 0, false)?.feedback.status, "correct");
  const flexibleOrder = lessons.find(lesson => lesson.id === "past-mission")!.assessment.find(item => item.policy.format === "order")!;
  assert(flexibleOrder.policy.format === "order" && flexibleOrder.policy.alternatives?.length);
  assert.equal(evaluate(flexibleOrder, flexibleOrder.policy.alternatives[0], "answer", 0, false)?.feedback.status, "correct");
  assert.equal(evaluate(flexibleOrder, flexibleOrder.policy.alternatives[0].slice(0, 2), "answer", 0, false)?.feedback.status, "partially_correct");
});

Deno.test("the expanded writing challenge covers every objective, preserves retries and requires new evidence", () => {
  const challenge = activities(preview, "challenge:writing", "challenge", 0)!;
  assert.equal(challenge.bank.length, 24);
  assert.equal(new Set(challenge.bank.map(item => item.objective)).size, 17);
  assert(challenge.bank.every(item => !item.question.audioExercise));
  const missed = challenge.objectives[0].id;
  const partial = summarize(challenge.bank.map(question => ({ question, correct: question.objective !== missed })), challenge.objectives, "challenge");
  assert(!partial.passed);
  const retry = activities(preview, "challenge:writing", "challenge", 1, partial)!;
  assert(retry.bank.every(question => question.objective === missed));
  assert.notEqual(retry.bank[0].question.template, challenge.bank[0].question.template);
  const result = summarize(retry.bank.map(question => ({ question, correct: true })), challenge.objectives, "challenge", partial.demonstrated);
  assert(result.passed);
  const migrated = courseProgress(preview, true, [{
    target: "challenge:writing", kind: "challenge",
    result: { ...result, demonstrated: writing.lessons.map(lesson => lesson.objectives[0].id) },
  }], 0);
  assert.equal(migrated.next, "hira-a-k");
  assert(!migrated.chapters.includes("writing"));
  const passed = courseProgress(preview, true, [{ target: "challenge:writing", kind: "challenge", result }], 0);
  assert.equal(passed.lessons["hira-a-k"], "skipped_by_assessment");
  assert.equal(passed.next, preview.chapters[1].lessons[0].id);
  assert(permitted(preview, passed, passed.next!));
});

Deno.test("draft lessons require independent application and audio never changes checkpoint credit", () => {
  const lesson = expanded.lessons[0];
  const [recall, apply, repair] = lesson.questions;
  const audio = lesson.questions.find(item => item.question.audioExercise)!;
  assert(!summarize([{ question: recall, correct: true }, { question: repair, correct: true }], lesson.objectives, "lesson").passed);
  assert(!summarize([{ question: recall, correct: true }, { question: apply, correct: true, independent: false }], lesson.objectives, "lesson").passed);
  const passed = summarize([{ question: recall, correct: true }, { question: apply, correct: true },
    { question: audio, correct: false }], lesson.objectives, "lesson");
  assert(passed.passed);
  assert.equal(passed.total, 2);
});

Deno.test("multilingual audio grading distinguishes dictation, comprehension, and transcript assistance", () => {
  const lesson = expanded.lessons[0];
  const objective = lesson.objectives[0];
  const sentence = dictation({ transcript: "毎朝、水を飲みます。", meaning: "I drink water every morning." },
    "Type the sentence.", "毎朝、水を飲みます。", ["まいあさ、みずをのみます。"], "Use the object particle を.", ["I drink water every morning."])(
      { objective, level: "N5", subject: "Vocabulary" }, "apply", 10);
  const result = evaluate(sentence, "まいあさ みずをのみます！", "answer", 0, false, 0.5)!;
  assert.equal(result.feedback.status, "correct");
  assert.deepEqual(result.feedback.demonstrated, ["dictation"]);
  assert.equal(result.feedback.audio?.playbackRate, 0.5);
  assert.equal(reviewTarget(sentence, result, 0, false, false), "dictation");
  for (const wrong of ["まいあさ、みずがのみます", "まいあさ、みずをのみません"]) {
    assert.notEqual(evaluate(sentence, wrong, "answer", 0, false)?.feedback.status, "correct");
  }
  const english = evaluate(sentence, "I drink water every morning.", "answer", 0, false)!;
  assert.equal(english.feedback.status, "partially_correct");
  assert(english.feedback.semantic);
  assert.deepEqual(english.evidence, []);
  const listening = expanded.lessons.find(item => item.id === "kana-real-world")!.questions.find(item => item.question.audioExercise)!;
  const understood = evaluate(listening, "Bread and cake", "answer", 0, false)!;
  assert.deepEqual(understood.feedback.demonstrated, ["listeningComprehension"]);
  const assisted = evaluate(listening, "Bread and cake", "answer", 1, false)!;
  assert(assisted.feedback.audio?.assisted);
  assert.deepEqual(assisted.evidence, []);
  assert.equal(reviewTarget(listening, assisted, 1, false, false), undefined);
  const row: AssignmentRow = { id: "id", corrective: false, hint_count: 0, snapshot: listening, skill: listening.question.skill,
    sequence: 0, candidate_key: listening.question.template, concept: listening.question.concept, reason: "practice", introduced: false, answered_at: null };
  const publicActivity = presentActivity(row, { showHints: false } as SmartPreferences, "topic");
  assert.deepEqual(publicActivity.hints, []);
  assert(publicActivity.hintAvailable);
  assert.equal(publicActivity.feedback, undefined);
  assert.deepEqual(presentActivity({ ...row, hint_count: 1 }, { showHints: false } as SmartPreferences, "topic").hints, listening.hints);
  const concept = listening.question.concept;
  assert.deepEqual(audioPracticeFor("N5", new Set([concept + "|comprehension"])), []);
  assert.deepEqual(audioPracticeFor("N5", new Set([concept + "|listeningComprehension"])), [listening]);
  assert.deepEqual(audioPracticeFor("N4", new Set([concept + "|listeningComprehension"])), []);
});
