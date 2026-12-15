import assert from "node:assert/strict";
import { test } from "node:test";
import { answerHintFor } from "../src/lesson/answerHint.ts";
import { formatClock, presentPrompt, secondsUntil } from "../src/quizPresentation.ts";

test("quiz clocks account for delayed ticks and stop at zero", () => {
  assert.equal(secondsUntil(21000, 1000), 20);
  assert.equal(secondsUntil(21000, 20800), 1);
  assert.equal(secondsUntil(21000, 31700), 0);
  assert.equal(formatClock(605), "10:05");
  assert.equal(formatClock(0), "0:00");
});

test("display prompts retain kana hints and hide reverse vocabulary answers", () => {
  const term = "山";
  assert.deepEqual(presentPrompt({ type: "vocabulary", term, prompt: "What does 山（やま） mean?" }),
    { display: "山（やま）", instruction: "What does this mean?" });
  const prompt = "Which Japanese word means “mountain”?";
  assert.deepEqual(presentPrompt({ type: "reverseVocabulary", term, prompt }), { instruction: prompt });
  assert.deepEqual(presentPrompt({ type: "kanjiReading", term, prompt: "Type a kun’yomi reading of 山 in kana." }),
    { display: term, instruction: "Type a kun’yomi reading in kana." });
});

test("typed answers distinguish the required language, script and keyboard assistance", () => {
  const hint = instruction => answerHintFor({ instruction }, "native");
  assert.equal(hint("Play the audio and answer in English."), "Answer in English");
  assert.equal(hint("Use Latin letters."), "Answer in romaji · Latin letters");
  assert.equal(hint("Type one hiragana character."), "Answer in Japanese · Hiragana");
  assert.equal(hint("Use Japanese katakana."), "Answer in Japanese · Katakana");
  assert.equal(hint("Type the number of rhythmic units."), "Enter a number");
  assert.equal(answerHintFor({ instruction: "Use hiragana." }, "romaji-hiragana"), "Type romaji to enter Japanese");
});
