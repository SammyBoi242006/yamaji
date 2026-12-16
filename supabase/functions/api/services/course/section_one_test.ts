import assert from "node:assert/strict";
import type { CourseProgress, CourseRun } from "../../../_shared/course.ts";
import type { JapaneseAudio, SmartAnswer } from "../../../_shared/smart.ts";
import type { RequestContext } from "../../_shared/auth.ts";
import { evaluate } from "../smart/evaluation.ts";
import { compareMistake } from "./adaptive.ts";
import { courseById } from "./catalog.ts";
import { compileAssessment } from "./courseEducation.ts";
import { firstStepsDatabase } from "./fixtures/firstStepsDatabase.ts";
import { firstSteps, firstStepsUnits, firstStepsVocabulary, sectionOne } from "./firstSteps/index.ts";
import { ambiguousSound, asKatakana, basics, combinations, extensions, modified, soundConcept } from "./firstSteps/sectionSounds.ts";
import type { CourseQuestion } from "./model.ts";
import { courseProgress, permitted } from "./progression.ts";
import { courseController } from "./service.ts";

const { course, content, validation, publication, audioManifest } = sectionOne;
const nodes = firstStepsUnits.flatMap(unit => unit.nodes);
const canonical = (item: CourseQuestion): SmartAnswer => item.policy.format === "choice"
  ? item.question.options![Number(item.policy.correct)].id : item.policy.format === "order" ? item.policy.correct : item.policy.answer;
const fixture: JapaneseAudio = { source: "bundled", id: "fixture", asset: "fixture.wav", reviewed: true, license: "test", version: 1 };
const sources = new Map(content.objectives.map(source => [source.objective.id, source]));

Deno.test("the full Section 1 authoring graph preserves Phase 5 and exhaustively covers kana", () => {
  assert.equal(nodes.length, 89);
  assert.deepEqual(firstStepsUnits.map(unit => unit.nodes.length), [6, 6, 6, 6, 6, 6, 6, 6, 6, 7, 7, 6, 9, 6]);
  assert.deepEqual(content.assessments.slice(0, 140).map(item => [item.id, item.version, item.prompt, item.mode]),
    firstSteps.content.assessments.map(item => [item.id, item.version, item.prompt, item.mode]));
  const introduced = new Set(nodes.flatMap(node => node.introduces));
  for (const group of [basics, modified, combinations.flat()]) for (const glyph of group) {
    assert(introduced.has(glyph), glyph);
    assert(introduced.has(asKatakana(glyph)), asKatakana(glyph));
  }
  for (const glyph of [...extensions, ...Array.from("っッゃゅょャュョー")]) assert(introduced.has(glyph));
  assert.equal(new Set(content.assessments.map(item => item.id)).size, content.assessments.length);
  assert.equal(new Set(audioManifest.map(item => item.id)).size, audioManifest.length);
  assert(validation.every(record => record.issues.every(issue => issue.severity === "review" || issue.code === "missing_audio")));
  assert(publication.every(record => record.issues.length > 0 && record.item.publication.reviews.length === 0));
  assert(audioManifest.every(asset => asset.source === "pending_recording" && asset.license === null && !asset.offline));
  assert(firstStepsVocabulary.has("オレンジ"));
  assert(!nodes[70].items.some(item => item.teachingWords.includes("オレンジ")));
  for (const item of content.assessments) if (item.media?.kind === "audio-recognition" && item.media.transcript.length === 1)
    assert(!ambiguousSound(item.media.transcript), item.id);
  const placement = courseProgress(course, false, [], 0);
  for (const chapter of course.chapters.filter(chapter => chapter.placement)) assert(permitted(course, placement, "checkpoint:" + chapter.id));
  assert.equal(permitted(course, placement, "checkpoint:first-katakana"), undefined);
  assert.equal(courseById(course.id), undefined);
  assert.equal(courseById(course.id, 1), firstSteps.course);
});

Deno.test("the N5 course and separate First Steps release both require sign-in for playback", async () => {
  const request = (path: string) => courseController(new Request("http://local" + path), {} as RequestContext, path,
    { firstStepsPreview: false, firstStepsRelease: true, curriculumPreview: false });
  const catalogue = await (await request("/courses"))!.json();
  assert.deepEqual(catalogue.courses.filter((item: { level: string }) => item.level === "N5"), [
    {level:"N5",title:"Japanese N5",available:true,courseId:"n5-japanese"},
  ]);
  const n5 = await (await request("/courses/n5-japanese")).json();
  assert(!n5.preview);
  assert.equal(n5.chapters.length,12);
  assert.equal((await request("/courses/n5-japanese/progress")).status,401);
  assert.equal(catalogue.firstSteps.title, "First Steps");
  assert.equal(catalogue.firstSteps.courseId, course.id);
  const publicRoadmap = await (await request("/courses/" + course.id))!.json();
  assert.equal(publicRoadmap.earlyAccess, true);
  assert.equal(publicRoadmap.chapters.flatMap((chapter: { lessons: unknown[] }) => [...chapter.lessons, "checkpoint"]).length, 89);
  assert.equal((await request("/courses/" + course.id + "/progress"))?.status, 401);
  assert.equal((await request("/courses/japanese-foundations"))?.status, 200);
});

Deno.test("each keyed answer and approved alternative grades correctly while writing and listening stay separate", () => {
  for (const item of content.assessments) {
    const candidate = compileAssessment(item.media ? { ...item, media: { ...item.media, exercise: { kind: item.media.kind, audio: fixture } } } : item,
      sources.get(item.objective)!);
    const expected = [canonical(candidate), ...item.mode === "text" ? item.alternatives.map(form => form.text) : []];
    for (const answer of expected) assert.equal(evaluate(candidate, answer, "answer", 0, false)!.feedback.status, "correct", item.id + " " + answer);
    if (item.mode === "choice") for (const option of item.distractors) {
      const { feedback } = evaluate(candidate, option.id, "answer", 0, false)!;
      assert.equal(feedback.status, "incorrect", item.id);
      assert.equal(feedback.correction, option.explanation);
    }
  }
  const timing = course.chapters[8].lessons.at(-1)!.questions;
  const blocked = timing.find(question => question.question.audioExercise?.kind === "sound-discrimination")!;
  assert.equal(evaluate(blocked, canonical(blocked), "answer", 0, false)!.feedback.status, "invalid_question");
  const missingVowel = timing.find(item => item.policy.format === "text" && item.policy.answer === "がっこう")!;
  const feedback = evaluate(missingVowel, "がっこ", "answer", 0, false)!.feedback;
  assert.equal(feedback.educational?.possibleMistakes[0]?.category, "vowel_length");
  assert.match(feedback.correction ?? "", /う/u);
  assert.equal(evaluate(missingVowel, "school", "answer", 0, false)!.feedback.educational?.objectiveDemonstrated, false);
  const coffee = course.chapters[13].lessons.at(-1)!.questions.find(item => item.policy.format === "text" && item.policy.answer.startsWith("コーヒー"))!;
  assert.equal(evaluate(coffee, "コーヒーをお願いします。", "answer", 0, false)!.feedback.status, "correct");
  assert.equal(evaluate(coffee, "コーヒおねがいします", "answer", 0, false)!.feedback.educational?.objectiveDemonstrated, false);
});

Deno.test("directional repeated mistakes select the corresponding authored visual contrast", () => {
  for (const [glyph, confusion, chapter] of [["め", "ぬ", 4], ["シ", "ツ", 9]] as const) {
    const concept = soundConcept(glyph), confusedWith = soundConcept(confusion);
    const records = ["a", "b", "c"].map((id, index) => ({
      id, version: 1, question: id, family: "visual-contrast", skill: "recognition" as const, concept, confusedWith,
      dimension: "visual_recognition" as const, mode: "recognition" as const, correct: false, session: "r" + id, time: (index + 1) * 86_400_000,
      revealed: false, mistake: "visual_confusion" as const,
    }));
    const block = compareMistake(records[2], records, course.chapters[chapter].lessons.flatMap(lesson => lesson.blocks));
    assert.equal(block?.kind, "sound-comparison");
    if (block?.kind === "sound-comparison") assert.deepEqual(block.cards.map(card => card.text).sort(), [glyph, confusion].sort());
  }
});

Deno.test("all 89 First Steps nodes play through the course controller, store coverage and keep published evidence isolated", async () => {
  const learner = "71111111-1111-4111-8111-111111111111";
  const { db, client } = await firstStepsDatabase(learner);
  const root = "/courses/" + course.id;
  const ctx = { user: { id: learner } } as RequestContext;
  const request = async <T>(path: string, body?: Record<string, unknown>): Promise<T> => {
    const response = await courseController(new Request("http://local" + root + path, body && { method: "POST", body: JSON.stringify(body) }),
      ctx, root + path, { database: () => client, firstStepsPreview: true, curriculumPreview: false });
    assert(response?.ok, path + " " + (response && await response.clone().text()));
    return response.json();
  };
  try {
    const old = firstSteps.course.chapters[0].lessons[0];
    const legacy = await db.query<{ id: string }>("select public.course_begin($1,$2,1,$3,'lesson',$4,$5,$6,$7) as id",
      [learner, course.id, old.id, old.blocks.length, old.questions.length, {}, old.questions]);
    let run = await request<CourseRun>("/runs", { target: old.id });
    assert.equal(run.id, legacy.rows[0].id);
    assert.equal(run.version, 1);
    let ran = 0;
    let restarted = false;
    let retried = false;
    for (const [index, chapter] of course.chapters.entries()) {
      for (const target of [...chapter.lessons.map(node => node.id), "checkpoint:" + chapter.id]) {
        const before = await request<CourseProgress>("/progress");
        assert.equal(before.next, target);
        run = await request<CourseRun>("/runs", { target });
        assert.equal(run.version, ran ? 2 : 1);
        if (target === "checkpoint:first-conversations") {
          const { rows: [row] } = await db.query<{ preferences: { firstStepsCredit: string[] } }>(
            "select s.preferences from smart_sessions s join course_runs r on r.smart_session=s.id where r.id=$1", [run.id]);
          assert(row.preferences.firstStepsCredit.length > 40);
          assert(row.preferences.firstStepsCredit.every(id => id.includes(":hiragana-recognition:") || id.includes(":katakana-recognition:") ||
            id.includes(":hiragana-recall:") || id.includes(":katakana-recall:")));
        }
        for (let retry = 0; retry < 2; retry++) {
          const prefix = "/runs/" + run.id;
          for (let step = 0; run.status !== "complete" && step < 285; step++) {
            if (run.document) {
              run = await request(prefix + "/next", { block: run.block });
              continue;
            }
            assert(run.activity, target + " missing activity");
            const assignment = run.activity.id;
            const { rows: [row] } = await db.query<{ snapshot: CourseQuestion }>("select snapshot from smart_assignments where id=$1", [assignment]);
            const snapshot = row.snapshot;
            const missing = snapshot.question.previewAudio;
            const miss: boolean = target === "checkpoint:basic-hiragana" && !retried && retry === 0 && step === 0;
            const answer: SmartAnswer = miss ? snapshot.question.options!.find(option => option.id !== canonical(snapshot))!.id : canonical(snapshot);
            const input: Record<string, unknown> = { assignment, requestId: crypto.randomUUID(), answer: missing ? null : answer, inputMode: "native" };
            const action = missing ? "skip" : "answer";
            run = await request(prefix + "/" + action, input);
            if (miss) {
              assert.equal(run.feedback?.expected, "");
              const resumed = await request<CourseRun>(prefix);
              assert.equal(resumed.id, run.id);
              assert.equal(resumed.assessmentPart, run.assessmentPart);
              assert.deepEqual(resumed.activity?.question.options, run.activity?.question.options);
              const same = await request<CourseRun>(prefix + "/" + action, input);
              assert.equal(same.completed, run.completed);
              restarted = true;
            }
            run = await request(prefix + "/next", { assignment });
          }
          assert.equal(run.status, "complete", target);
          if (run.result!.passed) break;
          assert.equal(target, "checkpoint:basic-hiragana", JSON.stringify(run.result));
          assert.equal(run.result!.needsWork.length, 1);
          assert(run.result!.demonstrated.length > 80);
          run = await request<CourseRun>("/runs", { target });
          assert.equal(run.budget, 1);
          retried = true;
        }
        assert(run.result?.passed, target + " " + JSON.stringify(run.result));
        if (target.startsWith("checkpoint:")) assert(run.result.unverified?.length, target);
        ran++;
      }
      console.log("Played Unit", index + 1, chapter.id, "through node", ran);
    }
    assert.equal(ran, 89);
    assert(restarted && retried);
    assert.equal((await request<CourseProgress>("/progress")).percent, 100);
    assert.equal(run.result?.sections?.length, 11);
    assert(run.result?.sections?.some(section => section.title === "Sound discrimination" && section.total === 0 && section.unverified > 0));
    assert.equal((await db.query<{ count: number }>("select count(*)::int as count from smart_mastery")).rows[0].count, 0);
    assert.equal((await db.query<{ count: number }>("select count(*)::int as count from smart_reviews")).rows[0].count, 0);
    await assert.rejects(() => db.query("insert into smart_sessions (learner_id,mode,budget,preferences,bank) values ($1,'topic',25,'{}','[]')", [learner]),
      /smart_sessions_budget_check/u);
  } finally {
    await db.close();
  }
});
