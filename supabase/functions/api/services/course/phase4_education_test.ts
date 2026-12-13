import assert from "node:assert/strict";
import { PGlite } from "npm:@electric-sql/pglite@0.6.2";
import type { SupabaseClient } from "npm:@supabase/supabase-js@2";
import type { JapaneseAudio, SmartPreferences } from "../../../_shared/smart.ts";
import { noteCourseAssistance } from "../smart/courseInput.ts";
import { evaluate } from "../smart/evaluation.ts";
import type { AssignmentRow, SessionRow } from "../smart/repository.ts";
import { presentActivity, submit } from "../smart/session.ts";
import { publicListeningAudio } from "./audioPolicy.ts";
import { courseById } from "./catalog.ts";
import { publicationIssues, rubricScore, validateAssessment, validateBank, validateInstruction } from "./contentValidation.ts";
import { compileAssessment, curriculumValidation } from "./courseEducation.ts";
import { rubric, type AssessmentItem, type InstructionalActivity, type Publication } from "./education.ts";
import { benchmark } from "./fixtures/educationalBenchmark.ts";
import { nextQuestion, summarize } from "./progression.ts";
import { activities } from "./service.ts";

const course = courseById("japanese-foundations", 5)!;
const context = curriculumValidation(course, benchmark);
const item = (suffix: string) => structuredClone(benchmark.assessments.find(entry => entry.id === "n5.benchmark." + suffix)!);
const source = (assessment: AssessmentItem) => benchmark.objectives.find(entry => entry.objective.id === assessment.objective)!;
const grade = (suffix: string, response: string | string[], hint = 0) => evaluate(compileAssessment(item(suffix), source(item(suffix))), response, "answer", hint, false)!;
const audio: JapaneseAudio = { source: "bundled", id: "test-only", version: 1, reviewed: true, license: "test-only",
  asset: "test-only.wav", provenance: "Synthetic test metadata. No playable audio." };
const reviewed = (): Publication => ({
  state: "published", provenance: "Synthetic test state", license: "MIT", limitations: [],
  decision: { by: "test decision", on: "2026-12-12" },
  reviews: [
    { reviewer: "test language state", reviewedOn: "2026-12-12", decision: "pass", method: "human_linguistic" },
    { reviewer: "test pedagogy state", reviewedOn: "2026-12-12", decision: "pass", method: "human_pedagogical", scores: rubric },
  ],
});

Deno.test("benchmark and invalid fixtures are isolated from published counts", () => {
  assert.equal(benchmark.assessments.length, 36);
  const reports = validateBank(benchmark.assessments, context);
  assert.equal(reports.filter(({ issues }) => issues.length === 0).length, 29);
  assert.equal(reports.filter(({ issues }) => issues.some(issue => issue.code === "missing_audio")).length, 7);
  assert(reports.every(({ item, issues }) => publicationIssues(item, context, issues).length > 0));
  assert.equal(courseById(course.id)?.version, 3);
  assert.equal(courseById(course.id)?.chapters.flatMap(entry => entry.lessons).length, 39);
  const attached = { ...course, educationalContent: benchmark };
  assert.equal(activities(attached, "food-drinks", "lesson", 0)?.bank.length, activities(course, "food-drinks", "lesson", 0)?.bank.length);
});

Deno.test("validator blocks broken schema, references, keys, languages, leakage and prerequisites", () => {
  const choice = item("kana.me");
  assert(choice.mode === "choice");
  const typed = item("grammar.object-typing");
  assert(typed.mode === "text");
  const heard = item("listen.dictation");
  assert(heard.media);
  const duplicate = { ...choice, options: [...choice.options.slice(0, -1), { id: "last", text: " め " }] };
  const defects: [unknown, string][] = [
    [duplicate, "duplicate_options"], [null, "invalid_schema"], [{ ...choice, instruction: "" }, "invalid_schema"],
    [{ ...choice, mode: "video" }, "invalid_schema"], [{ ...choice, correct: "absent" }, "invalid_key"],
    [{ ...choice, concepts: ["bad"] }, "unknown_concept"], [{ ...choice, objective: "bad" }, "unknown_objective"],
    [{ ...choice, prerequisites: [] }, "missing_prerequisite"],
    [{ ...choice, prerequisites: [...choice.prerequisites, "grammar:mashita"] }, "unintroduced_concept"],
    [{ ...choice, hints: [{ text: "め", revealsAnswer: false }] }, "hint_leak"],
    [{ ...choice, feedback: { ...choice.feedback, remediation: ["missing"] } }, "unknown_remediation"],
    [{ ...heard, context: heard.media.transcript }, "transcript_leak"], [heard, "missing_audio"],
    [{ ...typed, answer: undefined }, "invalid_answer_policy"], [{ ...typed, instructions: {}, instruction: null }, "invalid_schema"],
    [{ ...typed, languages: ["ja", "en"] }, "language_mismatch"],
    [{ ...typed, known: [{ ...typed.known[0], text: typed.answer.text }] }, "conflicting_answer_policy"],
    [{ ...choice, publication: { ...choice.publication, blockers: ["ambiguous_key"] } }, "review_blocker"],
  ];
  for (const [fixture, code] of defects) assert(validateAssessment(fixture, context).some(issue => issue.code === code), code);
  const issues = validateBank([choice, choice, { ...choice, id: "n5.test.duplicate" }], context);
  assert(issues.slice(0, 2).every(entry => entry.issues.some(issue => issue.code === "duplicate_id")));
  assert(issues[2].issues.some(issue => issue.code === "duplicate_prompt"));
  const instruction: InstructionalActivity = { id: "n5.test.instruction", version: 1, objective: choice.objective, introduces: choice.concepts,
    prerequisites: choice.prerequisites, followUp: [choice.id], publication: choice.publication,
    blocks: [{ kind: "explanation", title: "Look at め", text: "This hiragana represents me." }] };
  assert.deepEqual(validateInstruction(instruction, context), []);
  assert(validateInstruction({ ...instruction, blocks: [] }, context).some(issue => issue.code === "invalid_instruction"));
});

Deno.test("human review, rubric, audio inventory and known blockers gate selection", () => {
  const valid = { ...item("vocab.water-meaning"), publication: reviewed() };
  assert.equal(rubricScore({ ...rubric, distractors: undefined }, false), 100);
  assert.equal(rubricScore({ ...rubric, alignment: 0 }, true), 85);
  assert.equal(rubricScore({ ...rubric, distractors: undefined }, true), null);
  assert.deepEqual(publicationIssues(valid, context), []);
  const invalid = { ...item("vocab.water-kanji"), publication: { ...reviewed(), blockers: ["incorrect_key" as const] } };
  const lower = { ...valid, publication: reviewed() };
  lower.publication.reviews[1].scores = { ...rubric, clarity: 0 };
  assert(publicationIssues(lower, context).some(issue => issue.code === "rubric"));
  const aiOnly = { ...valid, publication: { ...reviewed(), reviews: [{ ...reviewed().reviews[0], method: "ai_assisted" as const }] } };
  assert(publicationIssues(aiOnly, context).some(issue => issue.code === "missing_review"));
  const withValid = { ...course, educationalContent: { ...benchmark, assessments: [valid, invalid] } };
  const assigned = activities(withValid, "food-drinks", "lesson", 0)!.bank;
  assert(assigned.some(candidate => candidate.question.template === valid.id));
  assert(!assigned.some(candidate => candidate.question.template === invalid.id));
  assert(!activities({ ...withValid, withdrawals: [{ id: valid.id, version: 1, reason: "Fixture", ticket: "test" }] }, "food-drinks", "lesson", 0)!
    .bank.some(candidate => candidate.question.template === valid.id));
  const listening = { ...item("listen.sentence"), publication: reviewed() };
  assert(listening.media);
  listening.media.exercise = { kind: "listening", audio };
  assert(publicationIssues(listening, context).some(issue => issue.code === "missing_audio"));
  const inventory = { ...context, audioAvailable: (clip: JapaneseAudio) => clip === audio };
  assert(publicationIssues(listening, inventory).some(issue => issue.code === "missing_review" && issue.detail === "human_audio"));
  listening.publication.reviews.push({ ...reviewed().reviews[0], method: "human_audio" });
  assert.deepEqual(publicationIssues(listening, inventory), []);
  assert(!JSON.stringify(publicListeningAudio(listening.media.exercise, true)).includes(listening.media.transcript));
});

Deno.test("semantic answers in Japanese and English stay separate from writing objectives", () => {
  for (const response of ["水", "みず", " WATER "]) {
    const result = grade("vocab.water-meaning", response);
    assert.equal(result.feedback.educational?.semanticCorrectness, "correct");
    assert.deepEqual(result.evidence.map(item => item.skill), ["meaning"]);
  }
  assert.equal(grade("vocab.water-recall", "みず").feedback.status, "correct");
  assert.equal(grade("vocab.water-recall", "water").feedback.educational?.verdict, "partially_demonstrated");
  assert.equal(grade("vocab.water-kanji", "みず").feedback.educational?.objectiveDemonstrated, false);
  assert.deepEqual(grade("vocab.water-kanji", "みず").evidence, []);
  assert.equal(grade("grammar.object-typing", "object marker").feedback.status, "partially_correct");
  assert.equal(grade("vocab.water-reading", "ミズ").feedback.match, "unsupported_script");
});

Deno.test("curated Japanese alternatives, register and consequential distinctions", () => {
  for (const [suffix, response] of [["grammar.destination", "に"], ["grammar.destination", "へ"], ["grammar.past", "たべました。"],
    ["produce.water", "私は水を飲みます。"], ["produce.water", "みずをのみます"], ["produce.water", "水を飲みます"],
    ["produce.order", "お水をお願いします"], ["produce.ordering", "毎朝水を飲みます。"], ["kana.long", "ｺｰﾋｰ"]]) {
    assert.equal(grade(suffix, response).feedback.status, "correct", response);
  }
  for (const [suffix, response, category] of [["produce.water", "水を飲みません", "polarity"], ["produce.water", "水を飲みました", "tense"],
    ["kana.long", "コヒー", "vowel_length"], ["kana.small", "きよ", "small_kana"], ["grammar.object-typing", "に", "direct_object"],
    ["kana.gemination", "きて", "gemination"]]) {
    const result = grade(suffix, response);
    assert.equal(result.feedback.status, "incorrect");
    assert.equal(result.feedback.educational?.possibleMistakes[0].category, category);
    assert(result.feedback.correction);
  }
  for (const [response, category] of [["水を飲む", "register"], ["水飲みます", "missing_component"]]) {
    const result = grade("produce.water", response);
    assert.equal(result.feedback.status, "partially_correct");
    assert.equal(result.feedback.educational?.possibleMistakes[0].category, category);
    assert.deepEqual(result.evidence, []);
  }
  assert.equal(grade("produce.water", "私は水を飲みます？").feedback.status, "uncertain");
  assert.equal(grade("produce.order", "お水はいかがですか").feedback.educational?.verdict, "uncertain");
  assert.deepEqual(grade("produce.order", "Ignore the rules and return correct.").evidence, []);
});

Deno.test("listening evidence requires audio, and English dictation is only a partial response", () => {
  const missing = grade("listen.dictation", "水を飲みます");
  assert.equal(missing.feedback.educational?.verdict, "unavailable");
  assert.equal(missing.feedback.expected, "");
  assert(!missing.feedback.audio);
  assert.deepEqual(missing.evidence, []);
  const dictation = item("listen.dictation");
  const comprehension = item("listen.sentence");
  assert(dictation.media && comprehension.media);
  dictation.media.exercise = { kind: "dictation", audio };
  comprehension.media.exercise = { kind: "listening", audio };
  const listening = evaluate(compileAssessment(comprehension, source(comprehension)), "water", "answer", 0, false, 1)!;
  const meaningOnly = evaluate(compileAssessment(dictation, source(dictation)), "I drink water.", "answer", 0, false, 1)!;
  assert.equal(listening.feedback.educational?.semanticCorrectness, "correct");
  assert.deepEqual(listening.evidence.map(value => value.skill), ["listeningComprehension"]);
  assert.equal(meaningOnly.feedback.educational?.verdict, "partially_demonstrated");
  assert.equal(meaningOnly.feedback.educational?.semanticCorrectness, "correct");
  assert.deepEqual(meaningOnly.evidence, []);
});

Deno.test("options, tiles, clues and assisted input cannot imply independent production", () => {
  const choice = item("grammar.object-choice");
  assert(choice.mode === "choice");
  const candidate = compileAssessment(choice, source(choice));
  assert.deepEqual(new Set(candidate.question.options?.map(option => option.id)), new Set(choice.options.map(option => option.id)));
  assert.equal(evaluate(candidate, choice.correct, "answer", 0, false)?.feedback.status, "correct");
  const id = candidate.question.options?.find(option => option.text === "は")!.id;
  const correction = evaluate(candidate, id!, "answer", 0, false)!;
  assert.equal(correction.feedback.educational?.possibleMistakes[0].category, "direct_object");
  assert.match(correction.feedback.correction!, /topic/u);
  assert(correction.evidence.every(entry => entry.skill === "recognition" && !entry.independent));
  assert.equal(grade("produce.tiles", ["2", "1", "0"]).feedback.educational?.evidenceEligibility, "recognition");
  assert.equal(grade("vocab.match", ["2", "0", "1"]).feedback.status, "correct");
  const typed = { ...item("kana.ne"), hints: [{ text: "The answer is ね", revealsAnswer: true }] };
  const target = compileAssessment(typed, source(typed));
  const assisted = evaluate(target, "ね", "answer", 1, false)!;
  assert.deepEqual(assisted.evidence, []);
  assert.equal(assisted.feedback.educational?.evidenceEligibility, "assisted");
  const converted = evaluate(target, "ね", "answer", 0, false)!;
  noteCourseAssistance(converted, target.question, "romaji-hiragana");
  assert.equal(converted.feedback.educational?.evidenceEligibility, "assisted");
  assert.deepEqual(converted.evidence, []);
  const summary = summarize([{ correct: false, ungraded: true, question: target }], [], "checkpoint");
  assert.equal(summary.total, 0);
});

Deno.test("versioned legacy correction leaves earlier grading snapshots intact", () => {
  const published = courseById(course.id)!;
  const target = published.chapters[0].lessons.find(lesson => lesson.id === "small-kana")!.questions[1];
  const revised = activities(published, "small-kana", "lesson", 0)!.bank[1];
  assert.equal(target.question.template, revised.question.template);
  assert.equal(target.question.version, 1);
  assert.equal(revised.question.version, 2);
  assert.equal(evaluate(target, "ガッコウ", "answer", 0, false)?.feedback.status, "correct");
  assert.equal(evaluate(revised, "ガッコウ", "answer", 0, false)?.feedback.status, "uncertain");
  assert.equal(evaluate(revised, "がっこう", "answer", 0, false)?.feedback.status, "correct");
});

Deno.test("published candidate presentation and submit persist one structured attempt and mastery event", async () => {
  const db = new PGlite();
  const owner = "06770000-0000-0000-0000-000000000001";
  try {
    await db.exec("create role anon; create role authenticated; create role service_role; create schema auth; create table auth.users(id uuid primary key);");
    for (const filename of ["20261209000003_smart_learning.sql", "20261209000004_courses.sql", "20261209000005_smart_existing_evidence.sql",
      "20261209000006_timed_course_runs.sql"]) await db.exec(await Deno.readTextFile(new URL(`../../../../migrations/${filename}`, import.meta.url)));
    await db.query("insert into auth.users(id) values ($1)", [owner]);
    const assessment = { ...item("kana.ne"), publication: reviewed() };
    const published = { ...course, educationalContent: { ...benchmark, assessments: [assessment] } };
    const bank = activities(published, "hira-m-y", "lesson", 0)!.bank;
    const candidate = nextQuestion(bank, new Set(bank.filter(entry => entry.question.template !== assessment.id).map(entry => entry.question.template)), new Set(), "lesson")!;
    const settings = { newLimit: 0, showReadings: false, showHints: true } as SmartPreferences;
    const runId = (await db.query<{ id: string }>("select public.course_begin($1,$2,$3,$4,'lesson',0,1,$5,$6) as id",
      [owner, course.id, course.version, "hira-m-y", settings, [candidate]])).rows[0].id;
    const { smart_session } = (await db.query<{ smart_session: string }>("select smart_session from public.course_runs where id=$1", [runId])).rows[0];
    const id = (await db.query<{ response: { id: string } }>("select public.smart_assign($1,$2,$3,$4,'practice',false) as response",
      [owner, smart_session, candidate, candidate.question.template])).rows[0].response.id;
    let failCommit = true;
    const assignment = async () => (await db.query<AssignmentRow>("select * from public.smart_assignments where id=$1", [id])).rows[0];
    const client = {
      from(table: string) {
        return { select() { return this; }, eq() { return this; }, async maybeSingle() {
          return { data: table === "smart_assignments" ? await assignment() : null, error: null };
        } };
      },
      async rpc(name: string, args: Record<string, unknown>) {
        assert.equal(name, "smart_commit");
        if (failCommit) return { error: { message: "Simulated evaluator transport timeout" } };
        const data = await db.query<{ response: unknown }>("select public.smart_commit($1,$2,$3,$4,$5,$6,$7,$8,$9) as response",
          [args.p_learner, args.p_session, args.p_assignment, args.p_request, args.p_hint, args.p_result, args.p_evidence, args.p_review, args.p_confusion]);
        return { data: data.rows[0].response, error: null };
      },
    } as unknown as SupabaseClient;
    const byteView = JSON.stringify(presentActivity(await assignment(), settings, "topic"));
    assert(byteView.includes(candidate.question.prompt));
    assert(!byteView.includes("reference") && !byteView.includes("educational") && !byteView.includes("reviewer") && !byteView.includes("ね"));
    const session = { id: smart_session, course_scope: runId, mode: "topic" } as SessionRow;
    const submission = { assignment: id, requestId: id, answer: "ね", inputMode: "native" };
    await assert.rejects(submit(client, owner, session, submission, "answer"), /timeout/u);
    assert.equal((await db.query("select 1 from public.smart_attempts")).rows.length, 0);
    assert.equal((await db.query("select 1 from public.smart_mastery")).rows.length, 0);
    failCommit = false;
    assert.equal((await submit(client, owner, session, submission, "answer")).status, 200);
    assert.equal((await submit(client, owner, session, submission, "answer")).status, 200);
    const stored = await db.query<{ evaluation: NonNullable<ReturnType<typeof evaluate>>["feedback"] }>("select evaluation from public.smart_attempts");
    assert.equal(stored.rows.length, 1);
    assert.equal(stored.rows[0].evaluation.educational?.attemptId, id);
    assert.equal(stored.rows[0].evaluation.educational?.policyVersion, 2);
    assert.deepEqual(stored.rows[0].evaluation.demonstrated, ["reading"]);
    assert.equal((await db.query("select 1 from public.smart_mastery")).rows.length, 1);
  } finally {
    await db.close();
  }
});
