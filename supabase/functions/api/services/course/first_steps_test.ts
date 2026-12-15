import assert from "node:assert/strict";
import type { CourseProgress, CourseRun } from "../../../_shared/course.ts";
import type { JapaneseAudio, SmartAnswer } from "../../../_shared/smart.ts";
import type { RequestContext } from "../../_shared/auth.ts";
import { noteCourseAssistance, resolveCourseResponse } from "../smart/courseInput.ts";
import { evaluate } from "../smart/evaluation.ts";
import { availability, courseById } from "./catalog.ts";
import { compileAssessment } from "./courseEducation.ts";
import { firstStepsDatabase } from "./fixtures/firstStepsDatabase.ts";
import { firstSteps } from "./firstSteps/index.ts";
import { firstStepsId } from "./firstSteps/edition.ts";
import { summarizeFirstSteps } from "./firstSteps/progress.ts";
import type { CourseQuestion } from "./model.ts";
import { courseProgress, nextQuestion, permitted } from "./progression.ts";
import { activities, courseController } from "./service.ts";

const course = firstSteps.course;
const score = (item: CourseQuestion, value: SmartAnswer) => evaluate(item, value, "answer", 0, false, 1)!;
const definition = (node: string) => activities(course, node, node.startsWith("checkpoint:") ? "checkpoint" : "lesson", 0)!;
const canonical = (item: CourseQuestion): SmartAnswer => item.policy.format === "choice"
  ? item.question.options![Number(item.policy.correct)].id : item.policy.format === "order" ? item.policy.correct : item.policy.answer;

Deno.test("the preview contains all 140 specified items and is excluded from production", async () => {
  assert.deepEqual(course.chapters.map(chapter => chapter.lessons.length + Number(!!chapter.milestone)), [6, 6]);
  assert.deepEqual(course.chapters.map(chapter => chapter.title), ["Your First Japanese Sounds", "Building Your First Words"]);
  assert.equal(firstSteps.content.assessments.length, 140);
  assert.equal(new Set(firstSteps.content.assessments.map(item => item.id)).size, 140);
  assert.equal(firstSteps.validation.filter(entry => entry.issues.some(issue => issue.code === "missing_audio")).length, 46);
  assert(firstSteps.validation.every(entry => entry.issues.every(issue => issue.code === "missing_audio" || issue.severity === "review")));
  assert(firstSteps.publication.every(entry => entry.issues.length && entry.item.publication.reviews.length === 0));
  assert.equal(firstSteps.audioManifest.length, 21);
  assert.equal(firstSteps.audioManifest.filter(entry => entry.japanese === "え").length, 2);
  assert.equal(firstSteps.audioManifest.filter(entry => entry.pronunciationReview === "pending").length, 21);
  assert.equal(firstSteps.instruction.length, 10);
  assert.equal(availability(false)[0].available, false);
  assert.equal(availability(false)[0].courseId, undefined);
  assert.equal(availability(true)[0].courseId, firstStepsId);
  assert.equal(courseById("japanese-foundations")?.version, 3);
  const url = "/courses/" + firstStepsId;
  assert.equal((await courseController(new Request("http://test" + url), {} as RequestContext, url,
    { firstStepsPreview: false, curriculumPreview: false }))?.status, 404);
});

Deno.test("typed alternatives, sound confusions, hint assistance and per-cue matching", () => {
  const sample = (id: string, value: SmartAnswer) => {
    const item = firstSteps.content.assessments.find(item => item.id === id)!;
    const source = firstSteps.content.objectives.find(source => source.objective.id === item.objective)!;
    return score(compileAssessment(item, source), value);
  };
  for (const [id, value] of [["u1c-q13", "home"], ["u2n4-q05", "fall"], ["u1n3-q06", "I"], ["u1n4-q09", "illustration"]])
    assert.equal(sample(id, value).feedback.status, "correct");
  const listening = firstSteps.content.assessments.find(item => item.id === "u2n5-q07")!;
  const dictation = firstSteps.content.assessments.find(item => item.id === "u2n5-q13")!;
  const audio: JapaneseAudio = { source: "bundled", id: "fixture-only", asset: "fixture.wav", reviewed: true, license: "test", version: 1 };
  const withFixtureAudio = (item: typeof listening) => compileAssessment({ ...item, media: { ...item.media!, exercise: { kind: item.media!.kind, audio } } },
    firstSteps.content.objectives.find(source => source.objective.id === item.objective)!);
  assert.equal(sample("u2n5-q07", "train station").feedback.educational?.verdict, "unavailable");
  assert.equal(score(withFixtureAudio(listening), "train station").feedback.educational?.semanticCorrectness, "correct");
  const meaningOnly = score(withFixtureAudio(dictation), "train station");
  assert.equal(meaningOnly.feedback.educational?.objectiveDemonstrated, false);
  assert.deepEqual(meaningOnly.evidence, []);
  assert.equal(sample("u2n4-q08", "train station").feedback.educational?.semanticCorrectness, "not_applicable");
  const kana = definition("remember-vowels").bank.find(item => item.question.template === "u1n3-q01")!;
  const assisted = score(kana, "あ");
  assert.deepEqual(resolveCourseResponse(kana.question, "あ", "kana-keys"), { answer: "あ", assisted: true });
  assert.deepEqual(resolveCourseResponse(kana.question, "a", "romaji-hiragana"), { answer: "あ", assisted: true });
  noteCourseAssistance(assisted, kana.question, "kana-keys");
  assert.equal(assisted.feedback.educational?.objectiveDemonstrated, false);
  assert.equal(evaluate(kana, "あ", "answer", 3, false)?.feedback.educational?.objectiveDemonstrated, false);
  const matching = definition("vowel-family").bank.find(item => item.question.template === "u1n2-q08")!;
  assert(matching.policy.format === "order");
  const parts = [...matching.policy.correct];
  [parts[0], parts[4]] = [parts[4], parts[0]];
  const graded = score(matching, parts);
  assert.equal(graded.feedback.educational?.pairs?.filter(pair => pair.correct).length, 3);
  assert.deepEqual(graded.evidence, []);
  const audioPractice = definition("listen-type-repeat").bank.find(item => item.question.template === "u1n5-q09")!;
  const confused = score(audioPractice, "うえ");
  assert.match(confused.feedback.correction!, /Sound 1 is い/u);
  assert.equal(confused.feedback.educational?.objectiveDemonstrated, false);
  const k = definition("complete-k-family").bank.find(item => item.question.template === "u2n2-q01")!;
  assert.match(score(k, k.question.options!.find(option => option.text === "こ")!.id).feedback.correction!, /こ represents ko. け represents ke/u);
});

Deno.test("every authored answer key works and every distractor has specific feedback", () => {
  const fixture: JapaneseAudio = { source: "bundled", id: "fixture-only", asset: "fixture.wav", reviewed: true, license: "test", version: 1 };
  for (const item of firstSteps.content.assessments) {
    const source = firstSteps.content.objectives.find(source => source.objective.id === item.objective)!;
    const question = compileAssessment(item.media ? { ...item, media: { ...item.media, exercise: { kind: item.media.kind, audio: fixture } } } : item, source);
    assert.equal(score(question, canonical(question)).feedback.status, "correct", item.id);
    if (item.mode === "choice") for (const option of item.distractors) {
      const { feedback } = score(question, option.id);
      assert.equal(feedback.status, "incorrect", item.id + " " + option.id);
      assert.equal(feedback.correction, option.explanation);
    }
  }
});

Deno.test("placement skips only sight-reading lessons covered by the milestone", () => {
  const legacy = { target: "hiragana", kind: "lesson" as const, version: 3,
    result: { correct: 4, total: 4, passed: true, demonstrated: ["hiragana:core"], needsWork: [], accuracy: 100 } };
  let progress = courseProgress(course, true, [legacy], 0);
  assert.equal(progress.next, "first-three-sounds");
  assert(permitted(course, progress, "checkpoint:first-sounds"));
  assert.equal(permitted(course, progress, "checkpoint:first-words"), undefined);
  const run = definition("checkpoint:first-sounds");
  const results = run.bank.map(question => ({ question, correct: true, independent: true }));
  const summary = summarizeFirstSteps(results, run.objectives, run.bank, true);
  assert(summary.passed);
  assert(summary.unverified?.length);
  progress = courseProgress(course, true, [legacy, { target: "checkpoint:first-sounds", kind: "checkpoint", result: summary }], 0);
  assert.equal(progress.lessons["first-three-sounds"], "skipped_by_assessment");
  assert.equal(progress.lessons["vowel-family"], "skipped_by_assessment");
  assert.equal(progress.next, "remember-vowels");
  assert.equal(progress.lessons["listen-type-repeat"], undefined);
  assert.equal(progress.chapters.length, 0);
  const missed = summarizeFirstSteps(results.map((entry, index) => ({ ...entry, correct: index !== 0 })), run.objectives, run.bank, true);
  assert(missed.accuracy >= 80);
  assert.equal(missed.passed, false);
});

Deno.test("the actual course controller plays both units and resumes the milestone idempotently", async () => {
  const learner = "21111111-1111-4111-8111-111111111111";
  const { db, client } = await firstStepsDatabase(learner);
  const root = "/courses/" + firstStepsId;
  const ctx = { user: { id: learner } } as RequestContext;
  const request = async (path: string, body?: Record<string, unknown>) => {
    const response = await courseController(new Request("http://test" + root + path, body ? { method: "POST", body: JSON.stringify(body) } : undefined),
      ctx, root + path, { database: () => client, firstStepsPreview: true, curriculumPreview: false });
    assert(response?.ok, response && await response.clone().text());
    return response.json();
  };
  try {
    const oldLesson = activities(courseById("japanese-foundations")!, "hiragana", "lesson", 0)!;
    const old = oldLesson.bank[0];
    const { rows: [prior] } = await db.query<{ id: string }>("select public.course_begin($1,$2,3,$3,'lesson',0,1,$4,$5) as id",
      [learner, "japanese-foundations", "hiragana", {}, [old]]);
    const { rows: [priorRun] } = await db.query<{ smart_session: string }>("select smart_session from public.course_runs where id=$1", [prior.id]);
    const { rows: [priorAssignment] } = await db.query<{ item: { id: string } }>("select public.smart_assign($1,$2,$3,$4,'practice',false) as item",
      [learner, priorRun.smart_session, old, old.question.template]);
    const oldFeedback = score(old, canonical(old)).feedback;
    await db.query("select public.smart_commit($1,$2,$3,$3,0,$4,$5,null,null)", [learner, priorRun.smart_session, priorAssignment.item.id, oldFeedback, []]);
    let progress: CourseProgress = await request("/progress");
    assert.equal(progress.next, "first-three-sounds");
    let didReinforce = false;
    let didResume = false;
    let didFocusRetry = false;
    let played = 0;
    let attempts = 0;
    const teaching: string[] = [];
    for (let count = 0; count < 12; count++) {
      const target = progress.next!;
      let run: CourseRun = await request("/runs", { target });
      assert(run.preview);
      if (count === 1) assert.equal(run.activity?.question.prompt, "Which character represents i?");
      const prefix = "/runs/" + run.id;
      for (let step = 0; run.status !== "complete" && step < 30; step++) {
        if (run.document) {
          teaching.push(run.document.title);
          run = await request(prefix + "/next", { block: run.block });
          continue;
        }
        const assignment = run.activity!;
        assert(assignment);
        const { rows: [row] } = await db.query<{ snapshot: CourseQuestion }>("select snapshot from public.smart_assignments where id=$1", [assignment.id]);
        const question = row.snapshot;
        const playback = question.question.previewAudio;
        const action = playback ? "skip" : "answer";
        const wrong = count === 0 && question.question.template === "u1n1-q01";
        const assisted = target === "remember-vowels" && question.question.template === "u1n3-q02";
        if (question.reserve) didReinforce = true;
        const body = { assignment: assignment.id, requestId: crypto.randomUUID(), inputMode: assisted ? "romaji-hiragana" : "native", answer: playback ? null :
          wrong ? question.question.options!.find(option => option.text === "い")!.id : assisted ? "e" : canonical(question) };
        run = await request(prefix + "/" + action, body);
        attempts++;
        if (playback) played++;
        if (wrong) assert.match(run.activity?.feedback?.correction ?? "", /い represents i/u);
        if (target === "checkpoint:first-sounds" && !didResume) {
          assert.equal(run.feedback?.match, "recorded");
          assert.equal(run.feedback?.expected, "");
          const resumed: CourseRun = await request(prefix);
          assert.deepEqual(resumed.activity?.question.options, run.activity?.question.options);
          const repeated: CourseRun = await request(prefix + "/" + action, body);
          assert.equal(repeated.completed, resumed.completed);
          didResume = true;
        }
        run = await request(prefix + "/next", { assignment: assignment.id });
      }
      if (target === "remember-vowels") {
        assert.equal(run.result?.passed, false);
        assert.equal(run.result?.needsWork.length, 1);
        run = await request("/runs", { target });
        assert.equal(run.blockCount, 0);
        assert.match(run.activity?.question.prompt ?? "", /hiragana for e/u);
        const retryPrefix = "/runs/" + run.id;
        const assignment = run.activity!.id;
        await request(retryPrefix + "/answer", { assignment, requestId: crypto.randomUUID(), answer: "え" });
        attempts++;
        run = await request(retryPrefix + "/next", { assignment });
        didFocusRetry = true;
      }
      assert(run.result?.passed, target + " " + JSON.stringify(run.result));
      if (target.startsWith("checkpoint:")) assert(run.result.unverified?.length);
      if (target === "listen-type-repeat" || target === "understand-what-you-hear") assert.equal(run.optionalPractice?.length, 3);
      progress = await request("/progress");
    }
    assert.equal(progress.percent, Math.round(12 / 89 * 100));
    assert.equal(progress.next, "meet-s-sounds");
    assert.deepEqual(progress.chapters, ["first-sounds", "first-words"]);
    assert(didReinforce && didResume && didFocusRetry && played > 0);
    assert(teaching.includes("Find the right label"));
    assert.equal((await db.query("select 1 from public.smart_attempts")).rows.length, attempts + 1);
    const oldRows = await db.query<{ version: number; evaluation: { questionVersion: number } }>(
      "select r.version,a.evaluation from public.course_runs r join public.smart_assignments s on r.smart_session=s.session_id join public.smart_attempts a on a.assignment_id=s.id where r.id=$1",
      [prior.id]);
    assert.equal(oldRows.rows[0].version, 3);
    assert.equal(oldRows.rows[0].evaluation.questionVersion, old.question.version);
    assert.equal((await db.query("select 1 from public.smart_mastery")).rows.length, 0);
    assert.equal((await db.query("select 1 from public.smart_reviews")).rows.length, 0);
  } finally {
    await db.close();
  }
});

Deno.test("reinforcement selects an authored alternative for the missed kana", () => {
  const bank = definition("vowel-family").bank.filter(item => !item.beforeTeaching);
  const next = nextQuestion(bank, new Set(["u1n2-q02"]), new Set(["course:kana:hiragana:o"]), "lesson");
  assert.equal(next?.question.template, "u1n2-q04");
});
