import assert from "node:assert/strict";
import type { CourseRun } from "../../../_shared/course.ts";
import type { SmartAnswer, SmartPreferences } from "../../../_shared/smart.ts";
import type { RequestContext } from "../../_shared/auth.ts";
import { noteCourseAssistance } from "../smart/courseInput.ts";
import { evaluate } from "../smart/evaluation.ts";
import { diagnose, knowledge, observe, preferredDifficulty, type LearnObservation } from "../smart/learnEvidence.ts";
import { scheduleReview } from "../smart/scheduling.ts";
import { applicableDimensions, chooseLearnActivity, compareMistake, makeLearnPlan, reviewLimit, type LearnSeen } from "./adaptive.ts";
import { courseById, publishedVersions } from "./catalog.ts";
import { firstSteps } from "./firstSteps/index.ts";
import { firstStepsDatabase } from "./fixtures/firstStepsDatabase.ts";
import type { CourseQuestion } from "./model.ts";
import { activities, courseController } from "./service.ts";

const now = Date.UTC(2026, 11, 12, 12);
const day = 86_400_000;
const preview = firstSteps.course;
const published = courseById("japanese-foundations")!;
const available = preview.chapters.flatMap(chapter => [...chapter.lessons.flatMap(node => node.questions), ...chapter.milestone!.assessment]);
const item = (id: string) => available.find(candidate => candidate.question.template === id)!;
const settings = { sessionMinutes: 10, prioritizeReviews: true } as SmartPreferences;
const introduced = preview.chapters.flatMap(chapter => chapter.lessons.flatMap(node => node.references));
const canonical = (candidate: CourseQuestion): SmartAnswer => candidate.policy.format === "choice"
  ? candidate.question.options![Number(candidate.policy.correct)].id : candidate.policy.format === "order" ? candidate.policy.correct : candidate.policy.answer;
const option = (candidate: CourseQuestion, text: string) => candidate.question.options!.find(row => row.text === text)!.id;
const evaluated = (candidate: CourseQuestion, answer: SmartAnswer = canonical(candidate), id = "answer", time = now, hints = 0) => {
  const feedback = evaluate(candidate, answer, "answer", hints, false, 1)!.feedback;
  return observe({ assignment_id: id, session_id: id, snapshot: candidate, evaluation: feedback, submitted_at: new Date(time).toISOString(), assistance: hints });
};
const assigned = (snapshot: CourseQuestion, reason = "curriculum"): LearnSeen => ({ id: snapshot.question.template, candidate_key: snapshot.question.template, reason, snapshot });

Deno.test("A · beginners get instruction, coverage and a stable difficulty floor", () => {
  const lesson = preview.chapters[0].lessons[0];
  assert(lesson.blocks.length > 0);
  const plan = makeLearnPlan(preview, lesson.id, preview.chapters[0].id, lesson.questions, settings, [], [], introduced);
  const first = chooseLearnActivity(lesson.questions, plan, [], [], false, now);
  assert.equal(first.candidate?.question.template, "u1n1-q01");
  assert(plan.required.includes(item("u1n1-q01").objective));
  assert.equal(knowledge([], false).state, "not_introduced");
  assert.equal(knowledge([], true).state, "introduced");
  const initial = evaluated(item("u1n1-q01"))!;
  assert.equal(knowledge([initial, initial], true).state, "insufficient_evidence");
  assert.equal(preferredDifficulty([initial], 2), 2);
  const second = evaluated(item("u1n1-q04"), undefined, "second", now + 30_000)!;
  const third = evaluated(item("u1c-q01"), undefined, "third", now + day)!;
  assert.equal(knowledge([initial, second, third], true).state, "demonstrated");
  assert.equal(preferredDifficulty([initial, second, third], 2), 3);
  assert.equal(knowledge([initial, second, { ...third, family: "distinct-transfer" }], true).state, "strong");
});

Deno.test("B and F · visual recognition stays separate, missing audio and technical responses supply no misses", () => {
  const kana = item("u1n2-q01");
  const audio = item("u1n2-q07");
  assert.deepEqual([...applicableDimensions([kana, audio]).get(kana.question.concept)!], ["visual_recognition", "auditory_recognition"]);
  assert.equal(evaluated(audio), undefined);
  assert.equal(evaluated(kana)?.mode, "recognition");
  const formal = evaluate(kana, null, "report", 0, false)!.feedback;
  assert.equal(observe({ snapshot: kana, assignment_id: "technical", session_id: "s", evaluation: formal,
    submitted_at: new Date(now).toISOString(), assistance: 0 }), undefined);
  const unavailable = { ...audio, question: { ...audio.question, previewAudio: false, audioExercise: { ...audio.question.audioExercise!, optional: false } } };
  const plan = makeLearnPlan(preview, "vowel-family", "first-sounds", [unavailable, kana], settings, [], [], introduced);
  const chosen = chooseLearnActivity([unavailable, kana], plan, [], [], false, now);
  assert.equal(chosen.trace.rejected.audio_unavailable, 1);
  assert.equal(chosen.candidate, kana);
  assert.equal(diagnose([evaluated(kana)!]).length, 0);
});

Deno.test("C · repeat え→お across different questions, select authored contrast, and resolve only after later evidence", () => {
  const one = evaluated(item("u1n2-q01"), option(item("u1n2-q01"), "お"), "a", now - 2_000)!;
  const two = evaluated(item("u1n2-q03"), option(item("u1n2-q03"), "o"), "b", now - 1_000)!;
  assert.equal(one.confusedWith, "course:kana:hiragana:o");
  assert.equal(diagnose([one, one])[0].state, "possible");
  assert.equal(diagnose([one, two])[0].state, "repeated_pattern");
  const reverse = evaluated(item("u1n2-q02"), option(item("u1n2-q02"), "え"), "reverse", now)!;
  assert.equal(diagnose([one, two, reverse]).find(pattern => pattern.concept === reverse.concept)?.state, "possible");
  const comparison = compareMistake(two, [one, two], preview.chapters[0].lessons[1].blocks);
  assert(comparison?.kind === "sound-comparison");
  assert.deepEqual(comparison.cards.map(card => card.text), ["え", "お"]);
  const candidate = item("u1n3-q08");
  const lesson = preview.chapters[0].lessons[2];
  const plan = makeLearnPlan(preview, lesson.id, "first-sounds", lesson.questions, settings, [one, two], [], introduced);
  const seen = lesson.questions.filter(row => row !== candidate).map(row => assigned(row));
  const additional = chooseLearnActivity(lesson.questions, plan, seen, [], false, now);
  assert.equal(additional.candidate, candidate);
  assert.equal(additional.reason, "repeated_pattern");
  const assessment = evaluated(candidate, undefined, "c", now)!;
  assert.equal(diagnose([one, two, assessment])[0].state, "improving");
  const retention = evaluated(item("u1c-q02"), undefined, "d", now + day)!;
  assert.equal(diagnose([one, two, assessment, retention])[0].state, "resolved");
});

Deno.test("D and G · assisted production, answer-revealed repeats and English meaning stay separate", () => {
  const target = item("u1n3-q02");
  const assisted = evaluate(target, "え", "answer", 0, false)!.feedback;
  const evalResult = { feedback: assisted, evidence: [] };
  noteCourseAssistance(evalResult, target.question, "romaji-hiragana");
  const response = observe({ snapshot: target, assignment_id: "supported", session_id: "s", evaluation: assisted,
    submitted_at: new Date(now).toISOString(), assistance: 0 });
  assert.equal(response?.mode, "assisted");
  assert.equal(knowledge([response!], true).state, "insufficient_evidence");
  const revealed = evaluated(target, "え", "revealed", now - 1, 3)!;
  const plan = makeLearnPlan(preview, "remember-vowels", "first-sounds", [target], settings, [revealed], [], introduced);
  assert(chooseLearnActivity([target], plan, [], [], false, now).guided);
  assert(!chooseLearnActivity([target], plan, [], [], false, now + day).guided);
  const meaning = evaluated(item("u1c-q13"), "home")!;
  assert.equal(meaning.dimension, "semantic_recall");
  assert.equal(meaning.concept, "word:家");
  assert.equal(evaluated(item("u1n4-q07"), "home"), undefined);
});

Deno.test("H and I · a bounded review backlog preserves core and a finite bank has no invented replacement", () => {
  const available = activities(published, "hiragana", "lesson", 0)!.bank;
  const recall = available.find(row => row.policy.format === "text")!;
  const reserve = { ...recall, courseReview: true, question: { ...recall.question, template: "eligible-review-fixture" } };
  const bank = [reserve, ...available];
  const reviews = [...Array.from({ length: 40 }, (_, index) => ({ concept: "other:" + index, skill: "reading" as const, due_at: new Date(now - day).toISOString() })),
    { concept: recall.question.concept, skill: recall.question.skill, due_at: new Date(now - day).toISOString() }];
  const plan = makeLearnPlan(published, "hiragana", "writing", bank, { ...settings, learnMinutes: 5, learnPace: "comfortable" }, [], reviews, []);
  assert.equal(plan.optionalLimit, 1);
  assert.equal(plan.due.length, 1);
  assert.equal(reviewLimit(5), 1);
  assert.equal(chooseLearnActivity(bank, plan, [], [], false, now).reason, "due_review");
  const following = chooseLearnActivity(bank, plan, [assigned(recall, "due_review")], [], false, now);
  assert(following.candidate && !following.candidate.courseReview);
  const done = chooseLearnActivity(bank, plan, bank.map(row => assigned(row)), [], false, now);
  assert.equal(done.reason, "bank_exhausted");
  assert.equal(done.candidate, undefined);
  const locked = { ...recall, prerequisites: ["unknown-prerequisite"] };
  assert.equal(chooseLearnActivity([locked], plan, [], [], false, now).trace.rejected.prerequisite, 1);
  assert.equal(chooseLearnActivity([item("u1n1-q01")], plan, [], [], false, now).trace.rejected.content_environment, 1);
});

Deno.test("E and J · production reuses exact prior evidence and FSRS under concurrent replay while preview stays isolated", async () => {
  const learner = "71111111-1111-4111-8111-111111111111";
  const { db, client } = await firstStepsDatabase(learner);
  const node = activities(published, "hiragana", "lesson", 0)!;
  const candidate = node.bank.find(row => row.policy.format === "text")!;
  const graded = evaluate(candidate, canonical(candidate), "answer", 0, false)!;
  const track = scheduleReview(candidate.question.skill, null, graded, 0, Date.now() - 7 * day)!;
  const context = { user: { id: learner } } as RequestContext;
  const route = "/courses/" + published.id;
  const request = async (path: string, body?: Record<string, unknown>): Promise<CourseRun> => {
    const response = await courseController(new Request("http://test" + route + path, body ? { method: "POST", body: JSON.stringify(body) } : undefined),
      context, route + path, { database: () => client, firstStepsPreview: false, curriculumPreview: false });
    assert(response?.ok, response && await response.clone().text());
    return response.json();
  };
  try {
    const { rows: [normal] } = await db.query<{ id: string }>("insert into public.smart_sessions (learner_id,mode,budget,preferences,bank) values ($1,'smart',4,'{}','[]') returning id", [learner]);
    const assign = async (session: string, snapshot: CourseQuestion) => (await db.query<{ item: { id: string } }>(
      "select public.smart_assign($1,$2,$3,$4,'practice',false) as item", [learner, session, snapshot, snapshot.question.template])).rows[0].item.id;
    const practice = { ...candidate, education: undefined };
    const practiceGrade = evaluate(practice, canonical(practice), "answer", 0, false)!;
    const previous = await assign(normal.id, practice);
    await db.query("select public.smart_commit($1,$2,$3,$3,0,$4,$5,$6,null)", [learner, normal.id, previous, practiceGrade.feedback, practiceGrade.evidence, track]);
    await db.query("update public.smart_reviews set due_at=now()-interval '1 day' where learner_id=$1", [learner]);
    const sandbox = { ...candidate, previewPractice: true };
    const { rows: [scoped] } = await db.query<{ id: string }>("select public.course_begin($1,$2,1,'first-three-sounds','lesson',0,1,'{}',$3) as id", [learner, preview.id, [sandbox]]);
    const { rows: [scopedRun] } = await db.query<{ smart_session: string }>("select smart_session from public.course_runs where id=$1", [scoped.id]);
    const draft = await assign(scopedRun.smart_session, sandbox);
    await db.query("select public.smart_commit($1,$2,$3,$3,0,$4,'[]',null,null)", [learner, scopedRun.smart_session, draft, graded.feedback]);
    const forScope = async (isPreview: boolean) => (await db.query<{ assignment_id: string }>(
      "select assignment_id from public.learn_evidence($1,$2,$3,$4,$5,$6,10)",
      [learner, isPreview ? preview.id : published.id, isPreview ? preview.version : published.version, isPreview,
        publishedVersions(published.id), [candidate.question.concept]])).rows;
    assert.deepEqual((await forScope(false)).map(row => row.assignment_id), [previous]);
    assert.deepEqual((await forScope(true)).map(row => row.assignment_id), [draft]);
    let run = await request("/runs", { target: "hiragana" });
    const prefix = "/runs/" + run.id;
    const { rows: [saved] } = await db.query<{ preferences: { learnPlan: { history: LearnObservation[] } } }>(
      "select s.preferences from smart_sessions s join course_runs r on r.smart_session=s.id where r.id=$1", [run.id]);
    assert.deepEqual(saved.preferences.learnPlan.history.map(row => row.id), [previous]);
    while (run.document) run = await request(prefix + "/next", { block: run.block });
    assert.equal(run.recommendation?.reason, "due_review");
    assert.equal(run.activity?.question.prompt, candidate.question.prompt);
    const submission = { assignment: run.activity!.id, answer: canonical(candidate), requestId: crypto.randomUUID() };
    await Promise.all([request(prefix + "/answer", submission), request(prefix + "/answer", submission)]);
    assert.equal((await db.query("select 1 from smart_attempts where assignment_id=$1", [submission.assignment])).rows.length, 1);
    assert.equal((await db.query("select 1 from smart_review_events where assignment_id=$1", [submission.assignment])).rows.length, 1);
    assert.deepEqual((await db.query<{ attempts: number }>("select attempts from smart_mastery where learner_id=$1", [learner])).rows, [{ attempts: 2 }]);
    const resumed = await request(prefix);
    assert.equal(resumed.activity?.id, submission.assignment);
  } finally { await db.close(); }
});
