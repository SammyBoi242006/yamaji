import assert from "node:assert/strict";
import { test } from "node:test";
import { reviewAnswers } from "../src/study.ts";

const correct = { choice: "に", question: { prompt: "Choose a particle", answer: "に" } };

test("review keeps missed and skipped questions in their original positions", () => {
  const question = { prompt: "学校（　）行きます。", answer: "に", explanation: "に marks the destination. More detail." };
  const result = reviewAnswers({ answers: [correct, { question, choice: "を" }, { question, choice: "" }] });
  assert.deepEqual(result.map(row => row.number), [1, 2, 3]);
  assert.equal(result[1].choice, "を");
  assert.equal(result[1].correct, "に");
  assert.equal(result[1].explanation, "に marks the destination.");
  assert.equal(result[2].choice, "");
});

test("server-accepted alternatives do not appear as mistakes", () => {
  const result = reviewAnswers({ answers: [correct, { choice: "みず", question: { prompt: "Read 水", answer: "みず / すい" }, correct: true }] });
  assert.deepEqual(result[1], { number: 2, prompt: "Read 水", right: true, correct: "みず" });
  assert.ok(result.every(row => row.right && !("choice" in row) && !("explanation" in row)));
});

test("older cards with no explanation retain the translation", () => {
  const question = { prompt: "What did you hear?", audio: "山が見えます。", answer: "I can see a mountain." };
  const [row] = reviewAnswers({ answers: [{ question, choice: "" }] });
  assert.equal(row.prompt, question.audio);
  assert.match(row.explanation, /translates to/);
});
