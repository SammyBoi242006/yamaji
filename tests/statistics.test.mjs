import assert from "node:assert/strict";
import { test } from "node:test";
import { activityStats, durationText, inPeriod } from "../src/activityStats.ts";
import { quizBreakdown } from "../src/study.ts";

const date = (day, hour = 0) => new Date(2026, 0, day, hour).getTime();
const today = new Date(date(4, 12));
const session = (time, learner = "me") => ({ time, learner, seconds: 70, answers: [] });

test("daily stats use local midnight, separate activity kinds, and isolate learners", () => {
  const history = [session(date(-2)), session(date(-3, 23)), session(date(4, 9)), session(date(4), "other"), session(date(5))];
  const records = { lesson: date(4, 8), "card:id": date(4, 7), "kana:id": date(3, 9) };
  const { buckets, sessions } = activityStats(history, records, "me", "7 days", today);
  assert.equal(buckets.length, 7);
  assert.equal(sessions.length, 3);
  assert.equal(buckets[0].quizzes, 1);
  assert.equal(buckets[5].lessons, 1);
  assert.deepEqual([buckets[6].days, buckets[6].quizzes, buckets[6].lessons, buckets[6].other], [1, 1, 1, 1]);
  assert.equal(buckets.reduce((n, b) => n + b.days, 0), 3);
});

test("four weeks and multi-year history have no gaps or duplicate dates", () => {
  const history = Array.from({ length: 900 }, (_, i) => session(date(4 - i)));
  for (const range of ["4 weeks", "All time"]) {
    const { buckets } = activityStats(history, {}, "me", range, today);
    assert.ok(buckets.length <= 7);
    assert.equal(buckets.reduce((n, b) => n + b.total, 0), range === "4 weeks" ? 28 : 900);
    for (const s of history) assert.ok(buckets.filter(b => inPeriod(s.time, b)).length <= 1);
  }
  assert.equal(activityStats([], {}, "me", "All time", today).buckets[0].total, 0);
});

test("mixed sessions score each subject independently and listening stays separate", () => {
  const answer = (subject, choice, correct) => ({ question: { subject, answer: "A" }, choice, correct });
  const mixed = { ...session(0), mode: "Mixed", answers: [answer("Kanji", "A"), answer("Kanji", "B"), answer("Grammar", "")] };
  const audio = { ...session(1), mode: "Listening", answers: [answer("Reading", "B", true)] };
  const { overall, subjects, seconds } = quizBreakdown([mixed, audio]);
  assert.deepEqual(overall, { total: 4, correct: 2, skipped: 1 });
  const row = name => subjects.find(s => s.subject === name);
  assert.equal(row("Kanji").total, 2);
  assert.deepEqual(row("Kanji").sessions, [mixed]);
  assert.equal(row("Listening").correct, 1);
  assert.equal(row("Reading").total, 0);
  assert.equal(row("Grammar").skipped, 1);
  assert.equal(durationText(seconds), "2m 20s");
  assert.equal(durationText(3660), "1h 1m");
});
