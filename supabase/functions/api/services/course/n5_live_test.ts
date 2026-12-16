import assert from "node:assert/strict";
import type { CourseRun } from "../../../_shared/course.ts";
import type { RequestContext } from "../../_shared/auth.ts";
import { firstStepsDatabase } from "./fixtures/firstStepsDatabase.ts";
import { courseById } from "./catalog.ts";
import { type CourseQuestion, testedLessons } from "./model.ts";
import { activities, courseController } from "./service.ts";
import { type CompletedRun, courseProgress, permitted, summarize } from "./progression.ts";
import { allowedKanjiV1, units } from "./n5-c1.ts";
import { material } from "./n5-material.ts";
import { evaluate } from "../smart/evaluation.ts";

const course = courseById("n5-japanese")!;
function answer(q: CourseQuestion) {
  return q.policy.format === "choice"
    ? q.question.options![Number(q.policy.correct)].id
    : q.policy.format === "order"
    ? q.policy.correct
    : q.policy.answer;
}

Deno.test("All N5 units teach eligible kanji and all sections unlock in order", () => {
  const known = new Set(units.map((u) => u[1]).join(""));
  for (const unit of material) {
    for (const ch of unit.kanji) {
      assert(!known.has(ch));
      known.add(ch);
    }
    for (const ch of JSON.stringify(unit).match(/\p{Script=Han}/gu) ?? []) assert(known.has(ch), ch);
  }
  assert.deepEqual(known, new Set(allowedKanjiV1));
  for (const ch of JSON.stringify(course).match(/\p{Script=Han}/gu) ?? []) assert(known.has(ch), ch);
  assert.equal(course.chapters.length, 12);
  assert.equal(course.chapters.slice(0, 10).flatMap((c) => c.lessons).length, 220);
  const history: CompletedRun[] = [];
  const progress = () => courseProgress(course, true, history, 0);
  for (const chapter of course.chapters) {
    const gate = "checkpoint:" + chapter.id;
    assert(!permitted(course, progress(), gate));
    for (const lesson of chapter.lessons) {
      assert.equal(progress().next, lesson.id);
      assert(permitted(course, progress(), lesson.id));
      const bank = activities(course, lesson.id, "lesson", 0)!.bank;
      for (const item of [...bank, ...lesson.assessment]) {
        if (item.question.audioExercise) continue;
        const feedback = evaluate(item, answer(item), "answer", 0, false, 1)!.feedback;
        assert.equal(feedback.status, "correct", item.question.prompt);
        if (item.question.options) {
          assert.equal(new Set(item.question.options.map((o) => o.text)).size, item.question.options.length);
        }
      }
      const result = summarize(bank.map((question) => ({ question, correct: true })), lesson.objectives, "lesson");
      assert(result.passed, lesson.id);
      history.push({ kind: "lesson", target: lesson.id, result });
    }
    assert(permitted(course, progress(), gate));
    const bank = activities(course, gate, "checkpoint", 0)!.bank;
    assert(bank.length >= 16 && bank.length <= 24);
    const result = summarize(
      bank.map((question) => ({ question, correct: true })),
      testedLessons(chapter).flatMap((l) => l.objectives),
      "checkpoint",
    );
    assert(result.passed, gate);
    history.push({ kind: "checkpoint", target: gate, result });
  }
  assert.equal(progress().percent, 100);
});

Deno.test("Published N5 API persists lessons, resumes assignments and completes the course after targeted reassessment", async () => {
  const learner = crypto.randomUUID();
  const { db, client } = await firstStepsDatabase(learner);
  const ctx = { user: { id: learner } } as RequestContext;
  const request = async (path: string, body?: unknown) => {
    const route = "/courses/" + course.id + path;
    const response = await courseController(
      new Request("http://test" + route, body ? { method: "POST", body: JSON.stringify(body) } : undefined),
      ctx,
      route,
      { database: () => client },
    );
    assert(response.ok, await response.clone().text());
    return response.json();
  };
  try {
    for (let step = 0; step < course.chapters.reduce((n, c) => n + c.lessons.length + 1, 2); step++) {
      const target = (await request("/progress")).next;
      if (step === 21) assert.equal(target, "c1-1");
      if (step === 22) assert.equal(target, "checkpoint:c1");
      if (step === 23) assert.equal(target, "n5-u5-1");
      let run: CourseRun = await request("/runs", { target });
      assert(!run.preview);
      const prefix = "/runs/" + run.id;
      for (let i = 0; i < 32 && run.status !== "complete"; i++) {
        if (run.document) {
          run = await request(prefix + "/next", { block: run.block });
          continue;
        }
        const assignment = run.activity!.id;
        assert.equal((await request(prefix)).activity.id, assignment);
        const { rows: [row] } = await db.query<{ snapshot: CourseQuestion }>(
          "select snapshot from public.smart_assignments where id=$1",
          [assignment],
        );
        if (row.snapshot.question.audioExercise) {
          await request(prefix + "/skip", { assignment, requestId: crypto.randomUUID() });
        } else {await request(prefix + "/answer", {
            assignment,
            requestId: crypto.randomUUID(),
            inputMode: "native",
            answer: step === 20 && i === 0 ? "?????" : answer(row.snapshot),
          });}
        run = await request(prefix + "/next", { assignment });
      }
      if (step === 20) assert.equal(run.result?.needsWork.length, 1);
      else assert(run.result?.passed, target + JSON.stringify(run.result));
    }
    assert.equal((await request("/progress")).percent, 100);
  } finally {
    await db.close();
  }
});
