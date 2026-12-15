import test from "node:test";
import assert from "node:assert/strict";
import { studyRank } from "../src/study.ts";

const session = (count, learner) => ({
  learner,
  answers: Array.from({ length: count }, () => ({ choice: "a", question: { answer: "a" } })),
});

test("each promotion requires progressively more correct answers", () => {
  assert.equal(studyRank([]).current.title, "The Broken Samurai");
  const counts = [0, 50, 150, 300, 550, 900, 1400, 2100, 3100, 4500];
  for (let i = 1; i < counts.length; i++) {
    const before = studyRank([session(counts[i] - 1)]);
    const after = studyRank([session(counts[i])]);
    const halfway = studyRank([session((counts[i] + counts[i - 1]) / 2)]);
    assert.equal(halfway.progress, 0.5);
    assert.equal(before.next.threshold - before.xp, 10);
    assert.equal(after.current, before.next);
    assert.equal(after.current.index, i);
    assert.equal(after.progress, i === 9 ? 1 : 0);
  }
});

test("XP continues after the final rank", () => {
  const rank = studyRank([session(4501)]);
  assert.equal(rank.current.title, "The Raging Storm");
  assert.equal(rank.xp, 45010);
  assert.equal(rank.progress, 1);
  assert.equal(rank.next, undefined);
});

test("rank honors graded answers and includes legacy history but excludes other accounts", () => {
  const graded = { learner: "me", answers: [{ correct: true }, { correct: false }, { choice: "" }] };
  const rank = studyRank([session(2), session(10, "other"), graded], "me");
  assert.equal(rank.sessions, 2);
  assert.equal(rank.xp, 30);
});
