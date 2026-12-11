import assert from "node:assert/strict";
import { evaluate } from "../smart/evaluation.ts";
import { noteCourseAssistance, resolveCourseResponse } from "../smart/courseInput.ts";
import { assessmentAudioAllowed, publicListeningAudio } from "./audioPolicy.ts";
import { multimodalFixtures as refs } from "./fixtures/multimodal.ts";
import { summarize } from "./progression.ts";
import { courseById } from "./catalog.ts";

Deno.test("formal audio requires reviewed assets and its public dialogue has no transcripts", () => {
  const conversation = refs.cafe.questions[0];
  const exercise = conversation.question.audioExercise!;
  assert.equal(assessmentAudioAllowed(exercise), false);
  assert.equal(publicListeningAudio(exercise, true).dialogue?.allowLinePlayback, false);
  assert.ok(!("transcript" in publicListeningAudio(exercise, true).dialogue!.lines[0]));
  const reviewed = { source: "recorded" as const, id: "opaque-id", uri: "https://example.test/a.mp3", version: 1, reviewed: true as const, license: "Test asset license" };
  assert.equal(assessmentAudioAllowed({ kind: "sound-discrimination", audio: reviewed }), true);
  assert.equal(assessmentAudioAllowed({ kind: "sound-discrimination", audio: { ...reviewed, license: "" } }), false);
  assert.equal(courseById("japanese-foundations")!.chapters.flatMap(chapter => chapter.lessons).length, 39);
});

Deno.test("romaji assistance retains a correct response without unaided evidence or objective credit", () => {
  const question = refs.vocabulary.questions.find(item => item.question.assistedKana)!;
  const parsed = resolveCourseResponse(question.question, "mizu", "romaji-hiragana")!;
  assert.deepEqual(parsed, { answer: "みず", assisted: true });
  assert.equal(resolveCourseResponse(question.question, "miz", "romaji-hiragana"), undefined);
  assert.equal(resolveCourseResponse(question.question, "mizu", "romaji-katakana"), undefined);
  const evaluation = evaluate(question, parsed.answer, "answer", 0, false)!;
  assert.equal(evaluation.feedback.status, "correct");
  noteCourseAssistance(evaluation, question.question, "romaji-hiragana");
  assert.equal(evaluation.feedback.inputMode, "romaji-hiragana");
  assert.deepEqual(evaluation.evidence, []);
  assert.deepEqual(evaluation.feedback.demonstrated, []);
  assert.equal(summarize([
    { question, correct: true, independent: false, assistedInput: true },
    { question, correct: true, independent: false, assistedInput: true },
  ], refs.vocabulary.objectives, "lesson").passed, false);
});

Deno.test("English meaning is accepted in listening, and dictation preserves Japanese form evidence", () => {
  const text = refs.daily.questions.find(item => item.question.audioExercise?.kind === "dictation")!;
  const meaning = refs.vocabulary.questions.find(item => item.question.audioExercise?.kind === "audio-meaning")!;
  const lexical = refs.vocabulary.questions.find(item => item.question.assistedKana)!;
  const valid = evaluate(text, "まいあさ、みずをのみます。", "answer", 0, false, 0.75)!;
  assert.equal(valid.feedback.status, "correct");
  assert.equal(evaluate(text, "毎朝水を飲みません", "answer", 0, false, 1)?.feedback.status === "correct", false);
  const english = evaluate(text, "I drink water every morning.", "answer", 0, false, 1)!;
  assert.equal(english.feedback.match, "meaning_only");
  assert.deepEqual(english.evidence, []);
  assert.equal(evaluate(lexical, "water", "answer", 0, false)?.feedback.status, "partially_correct");
  const listening = evaluate(meaning, "water", "answer", 0, false, 1)!;
  noteCourseAssistance(listening, meaning.question, "native", 2);
  assert.equal(listening.feedback.status, "correct");
  assert.deepEqual(listening.feedback.demonstrated, ["listeningComprehension"]);
  assert.equal(listening.feedback.audio?.playbackCount, 2);
  assert.deepEqual(evaluate(meaning, "water", "answer", 1, false, 1)?.feedback.demonstrated, []);
});
