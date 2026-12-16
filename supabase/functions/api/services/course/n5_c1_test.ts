import assert from "node:assert/strict";
import { allowedKanjiV1, speakingPreview as course, units } from "./n5-c1.ts";
import { courseById } from "./catalog.ts";
import { type CompletedRun, courseProgress, permitted, summarize } from "./progression.ts";
import { activities, courseController } from "./service.ts";

const lessons = course.chapters[0].lessons;
const gate = "checkpoint:c1";
Deno.test("C1 stays private and introduces only the scoped kanji", () => {
  assert.equal(courseById(course.id), undefined);
  assert.equal(new Set(allowedKanjiV1).size, 80);
  assert.equal(lessons.length, 20);
  const known = new Set<string>();
  units.forEach(([title, kanji], i) => {
    for (const ch of kanji) {
      assert(allowedKanjiV1.includes(ch));
      known.add(ch);
    }
    const group = lessons.filter((l) => l.group === title);
    assert.equal(group.length, 5);
    for (const ch of JSON.stringify(group).match(/\p{Script=Han}/gu) ?? []) assert(known.has(ch), ch);
  });
  assert.equal(known.size, 14);
});

Deno.test("C1 requires teaching, practice and alternate reassessment after missing a critical objective", () => {
  const runs: CompletedRun[] = [];
  const state = () => courseProgress(course, true, runs, 0);
  const pass = (lesson: typeof lessons[number]) => {
    assert.equal(state().next, lesson.id);
    assert(permitted(course, state(), lesson.id));
    assert(!permitted(course, state(), gate));
    const bank = activities(course, lesson.id, "lesson", 0)!.bank;
    const result = summarize(
      bank.slice(0, 2).map((question) => ({ question, correct: true })),
      lesson.objectives,
      "lesson",
    );
    assert(result.passed);
    runs.push({ kind: "lesson", target: lesson.id, result });
  };
  lessons.forEach(pass);
  assert(permitted(course, state(), gate));
  const first = activities(course, gate, "checkpoint", 0)!;
  assert.equal(first.bank.length, 20);
  const goals = lessons.flatMap((l) => l.objectives);
  const result = summarize(first.bank.map((question, i) => ({ question, correct: i !== 3 })), goals, "checkpoint");
  assert.equal(result.accuracy, 95);
  assert(!result.passed);
  runs.push({ kind: "checkpoint", target: gate, result });
  pass(lessons[3]);
  assert.equal(state().next, gate);
  const retry = activities(course, gate, "checkpoint", 1, result)!;
  assert.equal(retry.bank.length, 1);
  assert.notEqual(retry.bank[0].question.prompt, first.bank[3].question.prompt);
  const final = summarize([{ question: retry.bank[0], correct: true }], goals, "checkpoint", result.demonstrated);
  runs.push({ kind: "checkpoint", target: gate, result: final });
  assert.deepEqual(state().chapters, ["c1"]);
  assert.equal(state().percent, 100);
});

Deno.test("Only the configured preview owner can retrieve C1", async () => {
  const key = "YAMAJI_N5_PREVIEW_OWNER";
  const original = Deno.env.get(key);
  const path = "/courses/" + course.id;
  const get = (id?: string) =>
    courseController(
      new Request("http://test" + path),
      { user: id ? { id } : undefined } as Parameters<typeof courseController>[1],
      path,
    );
  try {
    Deno.env.set(key, "test-owner");
    assert.equal((await get()).status, 404);
    assert.equal((await get("other")).status, 404);
    const response = await get("test-owner");
    assert.equal(response.status, 200);
    assert.equal((await response.json()).playablePreview, true);
  } finally {
    if (original === undefined) Deno.env.delete(key);
    else Deno.env.set(key, original);
  }
});

Deno.test("A later section requires the challenge even after every lesson passed", () => {
  const next = { ...lessons[0], id: "fixture-next", requires: [] };
  const fixture = {
    ...course,
    chapters: [...course.chapters, { ...course.chapters[0], id: "fixture", lessons: [next] }],
  };
  const goals = lessons.flatMap((l) => l.objectives);
  const result = summarize(lessons.map((l) => ({ question: l.assessment[0], correct: true })), goals, "checkpoint");
  const history: CompletedRun[] = lessons.map((l) => ({ kind: "lesson", target: l.id, result }));
  assert(!permitted(fixture, courseProgress(fixture, true, history, 0), next.id));
  history.push({ kind: "checkpoint", target: gate, result });
  const progress = courseProgress(fixture, true, history, 0);
  assert.equal(progress.next, next.id);
  assert(permitted(fixture, progress, next.id));
});
