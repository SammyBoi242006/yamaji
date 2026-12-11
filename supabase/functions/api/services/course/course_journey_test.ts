import assert from "node:assert/strict";
import { PGlite } from "npm:@electric-sql/pglite@0.6.2";
import type { Objective } from "../../../_shared/course.ts";
import { evaluate } from "../smart/evaluation.ts";
import { reviewTarget, scheduleReview, type StoredReview } from "../smart/scheduling.ts";
import { courseById, referencesFor } from "./catalog.ts";
import type { CourseQuestion } from "./model.ts";
import { courseProgress, nextQuestion, permitted, summarize, type CompletedRun } from "./progression.ts";
import { activities, gradeUnanswered } from "./service.ts";

const owner = "06770000-0000-0000-0000-000000000011";
const stranger = "06770000-0000-0000-0000-000000000012";
const course = courseById("japanese-foundations")!;

Deno.test("N5 catalogue covers the pinned catalogue and keeps original authored assessments separate", () => {
  assert.equal(course.chapters.length, 12);
  assert.equal(course.chapters.flatMap(chapter => chapter.lessons).length, 39);
  assert.equal(course.final.length, 24);
  const catalogue = course.chapters.flatMap(chapter => chapter.lessons).flatMap(lesson => referencesFor(course.id, lesson.id));
  assert.equal(catalogue.filter(item => item.kind === "vocabulary").length, 674);
  assert.equal(catalogue.filter(item => item.kind === "kanji").length, 84);
  assert.equal(catalogue.filter(item => item.kind === "grammar").length, 81);
  const lessonPrompts = new Set(course.chapters.flatMap(chapter => chapter.lessons.flatMap(lesson => [...lesson.questions, ...lesson.assessment].map(q => q.question.prompt.trim()))));
  assert(course.final.every(item => !lessonPrompts.has(item.question.prompt.trim())));
  for (const chapter of course.chapters) {
    assert.equal(course.final.filter(item => chapter.lessons.some(lesson => lesson.objectives.some(objective => objective.id === item.objective))).length, 2);
  }
  const flexible = course.chapters.flatMap(chapter => chapter.lessons).find(lesson => lesson.id === "contextual-verbs")!.questions[0];
  for (const answer of ["eat", "tabemasu", "たべます"]) assert.equal(evaluate(flexible, answer, "answer", 0, false)?.feedback.score, 1);
  const english = evaluate(flexible, "eat", "answer", 0, false)!;
  assert.deepEqual(english.feedback.demonstrated, ["contextual"]);
  assert(english.feedback.notAssessed.includes("conjugation"));
  assert.equal(reviewTarget(flexible, english, 0, false, false), undefined);
});

for (const edition of [course, courseById(course.id, 4)!, courseById(course.id, 5)!]) Deno.test("PostgreSQL journey through N5 course edition " + edition.version, async () => {
  const course = edition;
  const db = new PGlite();
  try {
    await db.exec(`create role anon; create role authenticated; create role service_role bypassrls;
      create schema auth; create table auth.users(id uuid primary key);`);
    for (const file of ["20261209000003_smart_learning.sql", "20261209000004_courses.sql", "20261209000005_smart_existing_evidence.sql", "20261209000006_timed_course_runs.sql"]) {
      await db.exec(await Deno.readTextFile(new URL(`../../../../migrations/${file}`, import.meta.url)));
    }
    await db.query("insert into auth.users(id) values ($1),($2)", [owner, stranger]);
    await db.exec("set role authenticated");
    await assert.rejects(db.query("select * from public.course_runs"), /permission denied/);
    await db.exec("set role service_role");
    const records: CompletedRun[] = [];

    async function play(target: string, bank: CourseQuestion[], objectives: Objective[], blocks = 0, missFirst = false) {
      const current = courseProgress(course, !!records.length, records, 0);
      const allowed = permitted(course, current, target);
      assert(allowed, target);
      const begin = await db.query<{ id: string }>("select public.course_begin($1,$2,$3,$4,$5,$6,$7,$8,$9) as id",
        [owner, course.id, course.version, target, allowed.kind, blocks, bank.length, { newLimit: 8 }, bank]);
      const runId = begin.rows[0].id;
      const fetchRun = async () => (await db.query<{ smart_session: string; block_index: number; version: number; result: unknown }>("select smart_session,block_index,version,result from public.course_runs where id=$1", [runId])).rows[0];
      const run = await fetchRun();
      await db.query("select public.course_advance_block($1,$2,0)", [stranger, runId]);
      assert.equal((await fetchRun()).block_index, 0);
      for (let i = 0; i < blocks; i++) {
        await db.query("select public.course_advance_block($1,$2,$3)", [owner, runId, i]);
        if (i === 0 && !records.length) {
          const resumed: { rows: { id: string }[] } = await db.query<{ id: string }>("select public.course_begin($1,$2,$3,$4,$5,$6,$7,$8,$9) as id",
            [owner, course.id, course.version + 1, "hira-a-k", allowed.kind, blocks, bank.length, { newLimit: 8 }, bank]);
          await db.query("select public.course_advance_block($1,$2,0)", [owner, runId]);
          assert.equal(resumed.rows[0].id, runId);
          assert.equal((await fetchRun()).block_index, 1);
          assert.equal((await fetchRun()).version, course.version);
        }
      }
      assert.equal((await fetchRun()).block_index, blocks);

      const seen = new Set<string>();
      const failed = new Set<string>();
      const outcomes: { correct: boolean; question: CourseQuestion }[] = [];
      let question;
      while ((question = nextQuestion(bank, seen, failed, allowed.kind))) {
        const { policy, role } = question;
        const miss = missFirst && !seen.size;
        const response = policy.format === "choice" ? String(miss ? (Number(policy.correct) + 1) % policy.options.length : policy.correct)
          : policy.format === "order" ? policy.correct : policy.answer;
        const id = (await db.query<{ response: { id: string } }>("select public.smart_assign($1,$2,$3,$4,'practice',$5) as response",
          [owner, run.smart_session, question, question.question.template, role === "repair"])).rows[0].response.id;
        const skipAudio = course.preview && target === "hira-a-k" && question.question.audioExercise?.optional;
        const evaluation = evaluate(question, skipAudio ? null : response, skipAudio ? "skip" : "answer", 0, role === "repair",
          !skipAudio && question.question.audioExercise ? 0.75 : undefined)!;
        const correct = evaluation.feedback.status === "correct";
        assert.equal(correct, !miss && !skipAudio, question.question.prompt);
        const skill = reviewTarget(question, evaluation, 0, role === "repair", false);
        const previous = skill ? (await db.query<StoredReview>("select schedule,revision,due_at,retention from public.smart_reviews where learner_id=$1 and concept=$2 and skill=$3",
          [owner, question.question.concept, skill])).rows[0] : undefined;
        const event: ReturnType<typeof scheduleReview> = skill && allowed.kind === "lesson" ? scheduleReview(skill, previous ?? null, evaluation, 0, Date.now()) : null;
        const store = async (): Promise<string> => (await db.query<{ response: { outcome: string } }>("select public.smart_commit($1,$2,$3,$3,0,$4,$5,$6,null) as response",
          [owner, run.smart_session, id, evaluation.feedback, evaluation.evidence, event])).rows[0].response.outcome;
        assert.equal(await store(), "saved");
        if (!seen.size) assert.equal(await store(), "replayed");
        seen.add(question.question.template);
        if (!correct && !question.question.audioExercise?.optional) failed.add(question.objective);
        outcomes.push({ question, correct });
      }
      const summary = summarize(outcomes, objectives, allowed.kind);
      assert(summary.passed, target);
      await db.query("select public.course_finalize($1,$2,$3)", [owner, runId, summary]);
      assert.deepEqual((await fetchRun()).result, summary);
      records.push({ target, kind: allowed.kind, result: summary, version: course.version });
    }

    for (const chapter of course.chapters) {
      for (const lesson of chapter.lessons) await play(lesson.id, lesson.questions, lesson.objectives, lesson.blocks.length, lesson.id === "hiragana" || lesson.id === "hira-a-k");
      const checkpoint = `checkpoint:${chapter.id}`;
      const blueprint = activities(course, checkpoint, "checkpoint", 0)!;
      await play(checkpoint, blueprint.bank, blueprint.objectives);
    }
    const beforeFinal = courseProgress(course, true, records, 0);
    assert.equal(beforeFinal.next, "final");
    assert(beforeFinal.percent < 100);
    const final = activities(course, "final", "final", 0)!;
    await play("final", final.bank, final.objectives);
    const complete = courseProgress(course, true, records, 0);
    assert.equal(complete.finalPassed, true);
    assert.equal(complete.percent, 100);
    assert.equal(complete.chapters.length, 12);
    assert.equal(Object.keys(complete.lessons).length, course.version === 5 ? 113 : course.preview ? 51 : 39);
    if (course.preview) {
      const dimensions = await db.query<{ skill: string }>("select skill from public.smart_mastery where learner_id=$1 group by skill", [owner]);
      assert(dimensions.rows.some(row => row.skill === "dictation"));
      assert(dimensions.rows.some(row => row.skill === "auditoryRecognition"));
      assert(dimensions.rows.some(row => row.skill === "listeningComprehension"));
      const skips = await db.query<{ count: number }>("select count(*)::int as count from public.smart_attempts where learner_id=$1 and status='skipped'", [owner]);
      assert.equal(skips.rows[0].count, 1);
      const choice = course.chapters[0].lessons.find(lesson => lesson.id === "hira-s-t")!.questions.find(item => item.question.audioExercise)!;
      const next = await db.query<{ id: string }>("insert into public.smart_sessions (learner_id, mode,budget,preferences,bank) values ($1,'smart',4,$2,$3) returning id",
        [owner, { newLimit: 0 }, [choice]]);
      const smartSession = next.rows[0].id;
      const assignment = async (item: CourseQuestion) => (await db.query<{ response: { outcome: string } }>(
        "select public.smart_assign($1,$2,$3,$4,'weak_skill',false) as response", [owner, smartSession, item, item.question.template])).rows[0].response.outcome;
      assert.equal(await assignment({ ...choice, question: { ...choice.question, concept: "unseen-audio" } }), "limit");
      assert.equal(await assignment(choice), "assigned");
    }
    if (course.version === 5) {
      const target = "checkpoint:integrated";
      const definition = activities(course, target, "checkpoint", 0)!;
      const start = [owner, course.id, course.version, target, "checkpoint", 0, definition.bank.length, { newLimit: 8 }, definition.bank, 18];
      const begin = "select public.course_begin_timed($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) as id";
      const { rows: [{ id }] } = await db.query<{ id: string }>(begin, start);
      const [run] = (await db.query<{ smart_session: string; seconds: number }>(
        "select smart_session,extract(epoch from (expires_at-created_at))::int as seconds from public.course_runs where id=$1", [id])).rows;
      assert.equal(run.seconds, 18 * 60);
      assert.equal((await db.query<{ id: string }>(begin, [...start.slice(0, -1), 1])).rows[0].id, id);
      const prompt = definition.bank.find(item => item.question.audioExercise?.optional)!;
      const { rows: [{ response }] } = await db.query<{ response: { id: string } }>(
        "select public.smart_assign($1,$2,$3,$4,'practice',false) as response", [owner, run.smart_session, prompt, prompt.question.template]);
      const hint = await db.query<{ count: number }>("select public.smart_hint($1,$2,$3,0) as count", [owner, run.smart_session, response.id]);
      assert.equal(hint.rows[0].count, 1);
      const summary = summarize(gradeUnanswered(definition.bank, []), definition.objectives, "checkpoint");
      assert.equal(summary.total, 12);
      assert.equal(summary.correct, 0);
      assert(!summary.passed);
      await db.query("select public.course_finalize($1,$2,$3)", [owner, id, summary]);
      assert.equal((await db.query("select 1 from public.course_runs where id=$1 and finished_at is not null", [id])).rows.length, 0);
      await db.query("update public.course_runs set expires_at=now()-interval '1 second' where id=$1", [id]);
      const answer = evaluate(prompt, null, "skip", 1, false)!;
      await assert.rejects(db.query("select public.smart_commit($1,$2,$3,$3,1,$4,$5,null,null)",
        [owner, run.smart_session, response.id, answer.feedback, answer.evidence]), /timed assessment has ended/);
      await db.query("select public.course_finalize($1,$2,$3)", [owner, id, summary]);
      const scored = await db.query<{ result: unknown }>("select result from public.course_runs where id=$1 and finished_at is not null", [id]);
      assert.deepEqual(scored.rows[0].result, summary);
    }
    assert((await db.query<{ count: number }>("select count(*)::int as count from public.smart_review_events where learner_id=$1", [owner])).rows[0].count > 0);
  } finally { await db.close(); }
});
