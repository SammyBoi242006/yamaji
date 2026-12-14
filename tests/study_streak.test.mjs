import assert from "node:assert/strict";
import { test } from "node:test";
import { lessonStreak, nextStreakCelebration, streak, streakActivity, studyWeek } from "../src/study.ts";

const at = (day, hour = 12) => new Date(2026, 11, day, hour).getTime();

test("the first quiz or kana session claims one celebration across activity types", () => {
  const today = new Date(at(14));
  const quiz = lessonStreak([], { course: at(13) }, undefined, at(14, 8));
  assert.equal(quiz.days, 2);
  assert.equal(quiz.practice, 1);
  assert.equal(nextStreakCelebration(quiz, undefined, today), today.toDateString());
  const kana = lessonStreak([{ time: at(14, 8) }], {}, "kana:1", at(14, 9));
  assert.equal(nextStreakCelebration(kana, undefined, today), undefined);
  for (const id of ["kana:1", "course", "reviews:1", "smart:1", "pairs:1"]) {
    const first = lessonStreak([], {}, id, at(14, 8));
    assert.equal(nextStreakCelebration(first, undefined, today), today.toDateString());
    const later = lessonStreak([], { [id]: at(14, 8) }, undefined, at(14, 9));
    assert.equal(nextStreakCelebration(later, undefined, today), undefined);
  }
});

test("the weekly streak starts on Monday and leaves future days unchecked", () => {
  const monday = new Date(at(14));
  const week = studyWeek([{ time: at(14) }, { time: at(16) }], monday);
  assert.deepEqual(week.map(({ date }) => date.getDate()), [14, 15, 16, 17, 18, 19, 20]);
  assert.deepEqual(week.map(({ studied }) => studied), [true, false, false, false, false, false, false]);
  assert.equal(week[0].isToday, true);
});

test("a finished lesson extends the streak once per day across practice and lessons", () => {
  const practice = [{ time: at(13) }];
  const lessons = { morning: at(14, 9), evening: at(14, 19), following: at(15) };
  const morning = lessonStreak(practice, lessons, "morning");
  const evening = lessonStreak(practice, lessons, "evening");
  assert.equal(morning.days, 2);
  assert.equal(morning.advanced, true);
  assert.equal(morning.lessons, 1);
  assert.equal(evening.days, 2);
  assert.equal(evening.advanced, false);
  assert.equal(evening.activeDays, 2);
  assert.equal(evening.lessons, 2);
  assert.equal(lessonStreak([...practice, { time: at(14, 8) }], lessons, "morning").advanced, false);
  assert.equal(streak([...practice, ...Object.values(lessons).map(time => ({ time }))], new Date(at(16))), 3);
});

test("a completed lesson can show its results before the journal saves it", () => {
  const practice = [{ time: at(13) }];
  const finished = at(14);
  const immediate = lessonStreak(practice, {}, "newLesson", finished);
  assert.equal(immediate.days, 2);
  assert.equal(immediate.advanced, true);
  assert.deepEqual(immediate, lessonStreak(practice, { newLesson: finished }, "newLesson", finished));
});

test("the post-results step is offered once and only for a new streak day", () => {
  const today = new Date(at(14, 18));
  const lessons = { morning: at(14, 9), afternoon: at(14, 15) };
  const first = lessonStreak([], lessons, "morning");
  const later = lessonStreak([], lessons, "afternoon");
  const day = today.toDateString();
  assert.equal(nextStreakCelebration(first, undefined, today), day);
  assert.equal(nextStreakCelebration(first, day, today), undefined);
  assert.equal(nextStreakCelebration(later, undefined, today), undefined);
  assert.equal(nextStreakCelebration(first, undefined, new Date(at(15))), undefined);
  assert.equal(nextStreakCelebration(lessonStreak([], lessons, "legacy"), undefined, today), undefined);
});

test("a reset starts a fresh streak while preserving older activity and allowing a new celebration today", () => {
  const practice = [{ time: at(13) }, { time: at(14, 9) }];
  const lessons = { morning: at(14, 10), afternoon: at(14, 15) };
  const today = new Date(at(14, 18));
  const activity = streakActivity(practice, lessons, at(14, 12));
  assert.deepEqual(activity, { practice: [], lessons: { afternoon: at(14, 15) } });
  assert.equal(practice.length, 2);
  assert.equal(lessons.morning, at(14, 10));
  const result = lessonStreak(activity.practice, activity.lessons, "afternoon");
  assert.equal(result.days, 1);
  assert.equal(nextStreakCelebration(result, undefined, today), today.toDateString());
});

test("a lesson after a missed day starts a new streak", () => {
  const result = lessonStreak([{ time: at(11) }], { newLesson: at(14) }, "newLesson");
  assert.equal(result.days, 1);
  assert.equal(result.advanced, true);
  assert.equal(result.activeDays, 2);
});
