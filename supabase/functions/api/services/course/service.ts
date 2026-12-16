import { testedLessons } from "./model.ts";
import type { SupabaseClient } from "npm:@supabase/supabase-js@2";
import type { CourseProgress, CourseRun, EvidenceSummary, Objective } from "../../../_shared/course.ts";
import type { RequestContext } from "../../_shared/auth.ts";
import { cacheHeaders, json, problem } from "../../_shared/http.ts";
import { assignments, attempts, preferences, privateClient, result, savePreferences, sessionFields, type SessionRow } from "../smart/repository.ts";
import { presentActivity, submit } from "../smart/session.ts";
import { availability, courseById, referencesFor } from "./catalog.ts";
import { courseRoadmap, lessonGuide, type Course, type CourseQuestion } from "./model.ts";
import { courseProgress, nextQuestion, permitted, summarize, type CompletedRun, type Target } from "./progression.ts";
import { nextTeachingAudio, practiceProgress, presentLessonFeedback, presentTeachingBlock } from "./presentation.ts";
import { publicListeningAudio } from "./audioPolicy.ts";
import { educationalBank, scopeLegacy, withdrawn } from "./courseEducation.ts";
import { correctLegacy } from "./legacyCorrections.ts";
import { firstStepsId } from "./firstSteps/edition.ts";
import { firstStepsBank, sectionAssessmentCredit, summarizeFirstSteps } from "./firstSteps/progress.ts";
import { pronunciation } from "./firstSteps/content.ts";
import { chooseLearnActivity, compareMistake, learnSummary, recommendationFor } from "./adaptive.ts";
import { prepareLearnPlan } from "./adaptiveRepository.ts";
import { observe } from "../smart/learnEvidence.ts";
import { learnDurations, learnPaces } from "../../../_shared/learn.ts";
import type { LearnReason } from "../../../_shared/learn.ts";

type Run = CompletedRun & { id: string; course_key: string; version: number; smart_session: string; block_count: number; block_index: number; finished_at: string | null; expires_at: string | null };
export type Grade = { correct: boolean; question: CourseQuestion; independent?: boolean; assistedInput?: boolean; ungraded?: boolean };
const uuid = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const runFields = "id,course_key,version,target,kind,smart_session,block_count,block_index,finished_at,result,expires_at";
const missing = () => problem(404, "COURSE_NOT_FOUND", "This course or activity is unavailable.");
const expired = (run: Run) => !!run.expires_at && Date.parse(run.expires_at) <= Date.now();
const releaseEnabled = () => Deno.env.get("YAMAJI_N5_FIRST_STEPS_RELEASE") === "true";

export function activities(course: Course, target: string, kind: Target["kind"], retry: number, prior?: EvidenceSummary | null) {
  const eligible = (items: CourseQuestion[]) => course.level === "N5"
    ? items.map(correctLegacy).filter(item => !withdrawn(item, course.withdrawals)).map(scopeLegacy) : items;
  const chapter = course.chapters.find(item => target.endsWith(`:${item.id}`));
  const lesson = course.chapters.flatMap(item => item.lessons).find(item => item.id === target);
  if (course.playablePreview) {
    const node = kind === "lesson" ? lesson : kind === "checkpoint" ? chapter?.milestone : undefined;
    if (!node) return;
    return { lesson: kind === "lesson" ? node : undefined, title: node.title, node, bank: firstStepsBank(node, kind === "checkpoint", prior),
      objectives: node.objectives };
  }
  if (kind === "lesson" && lesson) return { lesson, title: lesson.title,
    bank: eligible([...lesson.questions, ...educationalBank(course, lesson.id)]).slice(0, 24), objectives: lesson.objectives };
  if (chapter && kind !== "final") {
    const required = testedLessons(chapter);
    const focused = prior?.needsWork.length ? required.filter(item => item.objectives.some(objective => prior.needsWork.includes(objective.id))) : required;
    const pairs = focused.map(item => {
      const choices = eligible(item.assessment);
      if (chapter.id.startsWith("mock-")) return choices;
      if (course.id === "n5-speaking-preview" || course.id === "n5-japanese") return [choices[retry % choices.length]];
      return retry % 2 ? [...choices].reverse() : choices;
    });
    const assessment = pairs.flat().length <= 24 ? pairs.flat() : [0, 1].flatMap(index => pairs.flatMap(pair => pair.slice(index, index + 1))).slice(0, 24);
    const audio = kind === "checkpoint" && !prior?.needsWork.length ? eligible(chapter.practiceAudio ?? []) : [];
    const bank = [...assessment, ...audio].slice(0, 24);
    return { title: kind === "checkpoint" ? chapter.checkpointTitle ?? `${chapter.title} checkpoint` : `${chapter.title} challenge`,
      bank, objectives: required.flatMap(item => item.objectives) };
  }
  if (kind === "final") {
    const groups = course.chapters.map(chapter => ({ chapter, keys: new Set(chapter.lessons.flatMap(lesson => lesson.objectives.map(goal => goal.id))) }));
    const bank = eligible(course.final).map(item => ({ ...item, objective: `final:${groups.find(group => group.keys.has(item.objective))!.chapter.id}` }));
    const objectives: Objective[] = course.chapters.map(chapter => ({ ...chapter.lessons[0].objectives[0], id: `final:${chapter.id}`, outcome: chapter.outcome }));
    return { title: course.finalTitle ?? `${course.level} final assessment`, bank: prior?.needsWork.length ? bank.filter(item => prior.needsWork.includes(item.objective)) : bank, objectives };
  }
}

async function loadRun(db: SupabaseClient, learner: string, id: string) {
  return result<Run | null>(await db.from("course_runs").select(runFields).eq("id", id).eq("learner_id", learner).maybeSingle());
}

async function progress(db: SupabaseClient, learner: string, course: Course): Promise<CourseProgress> {
  const [enrolled, history, current, due] = await Promise.all([
    db.from("course_enrollments").select("course_key").eq("learner_id", learner).eq("course_key", course.id).maybeSingle(),
    db.from("course_runs").select("target,kind,result,version").eq("learner_id", learner).eq("course_key", course.id).not("finished_at", "is", null).order("finished_at", { ascending: true }),
    db.from("course_runs").select("id,target").eq("learner_id", learner).eq("course_key", course.id).is("finished_at", null).maybeSingle(),
    course.preview ? Promise.resolve({ data: [], error: null }) :
      db.from("smart_reviews").select("concept,level:snapshot->question->>level").eq("learner_id", learner).lte("due_at", new Date().toISOString()),
  ]);
  const matching = result<{ level?: string }[]>(due).filter(item => item.level === course.level);
  const state = courseProgress(course, !!result(enrolled), result<CompletedRun[]>(history), matching.length, result<CourseProgress["active"] | null>(current) ?? undefined);
  if (state.next && (!course.preview || course.playablePreview)) state.recommendation = recommendationFor(state.active ? "resume" :
    state.lessons[state.next] === "needs_reinforcement" ? "reassessment" : "curriculum");
  return state;
}

function card(run: Run, title: string, state: Partial<CourseRun> = {}): CourseRun {
  return { id: run.id, title, target: run.target, kind: run.kind, version: run.version, block: run.block_index, blockCount: run.block_count,
    status: run.finished_at ? "complete" : "active", completed: 0, budget: 0, expiresAt: run.expires_at ?? undefined,
    finishedAt: run.finished_at ?? undefined, result: run.result ?? undefined, ...state };
}

async function runView(db: SupabaseClient, learner: string, run: Run, advance = false, expected?: string): Promise<CourseRun> {
  const course = courseById(run.course_key, run.version);
  const definition = course && activities(course, run.target, run.kind, 0);
  if (!definition) throw new Error("Pinned curriculum content is missing.");
  const preview = course.playablePreview;
  const makeCard = (state: Partial<CourseRun>) => card(run, definition.title, { preview,
    earlyAccess: preview && releaseEnabled() || undefined, ...state });
  const teaching = preview ? definition.lesson?.blocks.filter(block => block.kind !== "speaking") : definition.lesson?.blocks;
  const quickRetrieval = !!preview && run.block_count > 0 && !!definition.lesson?.questions.some(item => item.beforeTeaching);
  const beforeTeaching = quickRetrieval && run.block_index === 0;
  if (run.finished_at) {
    const history = await assignments(db, { id: run.smart_session });
    const answers = await attempts(db, learner, history);
    return makeCard({ optionalPractice: preview ? definition.lesson?.blocks.filter(block => block.kind === "speaking") : undefined,
      objectiveNames: Object.fromEntries(definition.objectives.map(goal => [goal.id, goal.outcome])), review: history.flatMap(item => {
      const answer = answers.find(value => value.assignment_id === item.id)?.evaluation;
      if (!answer) return [];
      const { question } = item.snapshot;
      const find = (id: string) => question.options?.find(option => option.id === id)?.text ?? "";
      const response = answer.original;
      const answerText = Array.isArray(response) ? response.map(find).join("")
        : typeof response === "string" ? question.input === "choice" ? find(response) : response : undefined;
      return [{ prompt: question.prompt, feedback: presentLessonFeedback(item.snapshot as CourseQuestion, answer) ?? answer, answerText }];
    }) });
  }
  if (!beforeTeaching && run.block_index < run.block_count) {
    const index = run.block_index - Number(quickRetrieval);
    const block = teaching?.[index];
    return makeCard({ lessonKind: definition.lesson?.kind,
      document: block && presentTeachingBlock(run.target, block), prefetchAudio: nextTeachingAudio(teaching?.[index + 1]) });
  }
  const smart = result<SessionRow>(await db.from("smart_sessions").select(`${sessionFields},course_scope`).eq("id", run.smart_session).eq("learner_id", learner).eq("course_scope", run.id).single());
  const list = await assignments(db, smart);
  const previous = list.filter(row => !!(row.snapshot as CourseQuestion).beforeTeaching === beforeTeaching).at(-1);
  const answers = await attempts(db, learner, list);
  const late = expired(run);
  const report = answers.find(answer => answer.assignment_id === previous?.id)?.evaluation;
  const assessment = run.kind !== "lesson";
  const bank = smart.bank as CourseQuestion[];
  const plan = smart.preferences.learnPlan?.version === 1 && smart.preferences.learnPlan.node === run.target &&
    smart.preferences.learnPlan.course === run.course_key && smart.preferences.learnPlan.edition === run.version ? smart.preferences.learnPlan : undefined;
  const recorded = new Map(answers.map(answer => [answer.assignment_id, answer]));
  const seen = list.map(row => ({ ...row, snapshot: row.snapshot as CourseQuestion }));
  const observations = plan ? seen.flatMap(row => {
    const answer = recorded.get(row.id);
    if (!answer) return [];
    const observation = observe({ ...answer, session_id: smart.id, snapshot: row.snapshot, corrective: row.corrective });
    return observation ? [observation] : [];
  }) : [];
  if (!late && previous && (!previous.answered_at || !advance || previous.id !== expected)) {
    const candidate = previous.snapshot as CourseQuestion;
    const activity = presentActivity(previous, smart.preferences, smart.mode, assessment ? undefined : presentLessonFeedback(candidate, report));
    if (!assessment && previous.hint_count > 0 && candidate.education && !("legacy" in candidate.education) && candidate.education.hintSound)
      activity.hintSound = pronunciation(candidate.education.hintSound);
    if (activity.question.audioExercise) {
      activity.question.context = undefined;
      activity.question.support = undefined;
      activity.question.audioExercise = publicListeningAudio(activity.question.audioExercise, assessment);
    }
    if (assessment) {
      activity.question.support = undefined;
      activity.question.assistedKana = undefined;
      if (!activity.question.audioExercise?.optional) { activity.hints = []; activity.hintAvailable = false; }
    }
    const answered = list.filter(item => answers.some(answer => answer.assignment_id === item.id)).map(item => item.snapshot as CourseQuestion);
    const priorLessons = course.chapters.flatMap(chapter => chapter.lessons);
    const contrast = plan && report && !assessment ? compareMistake(observations.find(row => row.id === previous.id), [...plan.history, ...observations],
      priorLessons.slice(0, priorLessons.findIndex(lesson => lesson.id === run.target) + 1).flatMap(lesson => lesson.blocks)) : undefined;
    return makeCard({ activity, lessonKind: definition.lesson?.kind, assessmentPart: assessment ? candidate.assessmentPart : undefined,
      plan: plan && { pace: plan.pace, minutes: plan.minutes },
      recommendation: plan && !assessment && ["reinforcement", "repeated_pattern", "due_review", "reassessment", "advance_difficulty", "modality_gap"].includes(previous.reason)
        ? recommendationFor(previous.reason as LearnReason) : undefined,
      contrast,
      questionPresentation: assessment ? undefined : candidate.presentation,
      practiceProgress: assessment ? undefined : practiceProgress(bank, answered, candidate),
      completed: answers.length, budget: smart.budget, feedback: assessment && report ? { ...report, status: "skipped", score: null, original: null, expected: "", reading: undefined, accepted: undefined, explanation: "Response recorded.",
        normalized: "", language: "none", confidence: 0, semantic: null, grammatical: null, errors: [], demonstrated: [], reinforce: [], notAssessed: [], correction: undefined, item: undefined, audio: undefined, educational: undefined, match: "recorded" } : undefined });
  }
  const graded = list.flatMap(row => {
    const result = recorded.get(row.id)?.evaluation;
    const assistedInput = !!result?.inputMode && result.inputMode !== "native";
    const ungraded = result?.status === "uncertain" || result?.status === "invalid_question";
    return result ? [{ correct: result.status === "correct" && (!assessment || result.confidence >= 0.9) &&
      (result.educational?.policyVersion !== 2 || result.educational.objectiveDemonstrated), ungraded,
      question: row.snapshot as CourseQuestion, independent: row.hint_count === 0 && !assistedInput && !(plan && row.corrective), assistedInput }] : [];
  });
  const failed = new Set(graded.filter(item => !item.correct && !item.ungraded && !item.question.question.audioExercise?.optional)
    .flatMap(item => preview ? [item.question.objective, item.question.question.concept] : [item.question.objective]));
  const questions = preview ? bank.filter(item => !!item.beforeTeaching === beforeTeaching) : bank;
  const decision = !late && plan && !assessment ? chooseLearnActivity(questions, plan, seen, observations, beforeTeaching) : undefined;
  const question = late ? undefined : decision ? decision.candidate : nextQuestion(questions, new Set(list.map(item => item.candidate_key)), failed, run.kind);
  if (question) {
    result(await db.rpc("smart_assign", { p_learner: learner, p_session: smart.id, p_snapshot: question, p_key: question.question.template,
      p_reason: decision?.reason ?? (question.role === "repair" ? "corrective_contrast" : "practice"),
      p_corrective: question.role === "repair" || !!decision?.guided }));
    return runView(db, learner, run);
  }
  if (beforeTeaching) {
    result(await db.rpc("course_advance_block", { p_learner: learner, p_run: run.id, p_expected: 0 }));
    return runView(db, learner, await loadRun(db, learner, run.id) ?? run);
  }
  const past = result<{ result: EvidenceSummary } | null>(await db.from("course_runs").select("result").eq("course_key", run.course_key)
    .eq("learner_id", learner).eq("target", run.target).eq("version", run.version).not("finished_at", "is", null).order("finished_at", { ascending: false }).limit(1).maybeSingle());
  const prior = assessment ? past?.result.demonstrated : undefined;
  const priorPreviewEvidence = [...past?.result.demonstrated ?? [], ...smart.preferences.firstStepsCredit ?? []];
  const summary = preview && "node" in definition && definition.node
    ? summarizeFirstSteps(graded, definition.objectives, assessment ? definition.node.assessment : definition.node.questions, assessment, priorPreviewEvidence)
    : summarize(late ? gradeUnanswered(bank, graded) : graded, definition.objectives as Objective[], run.kind, prior);
  if (plan) summary.learning = learnSummary(observations, plan.history, seen, summary.needsWork);
  result(await db.rpc("course_finalize", { p_learner: learner, p_run: run.id, p_result: summary }));
  const updated = await loadRun(db, learner, run.id);
  if (!updated?.finished_at) throw new Error("Course run could not be completed.");
  return runView(db, learner, updated);
}

export function gradeUnanswered(bank: CourseQuestion[], grades: Grade[]) {
  const recorded = new Map(grades.map(grade => [grade.question.question.template, grade]));
  return bank.map(question => recorded.get(question.question.template) ?? { question, correct: false, independent: false });
}

function randomOrder<T>(items: T[]) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export async function courseController(req: Request, ctx: RequestContext, path: string, options: {
  database?: () => SupabaseClient; firstStepsPreview?: boolean; curriculumPreview?: boolean; firstStepsRelease?: boolean;
} = {}) {
  const [, id, root, runId, action, extra] = path.split("/").filter(Boolean);
  const firstStepsPreview = options.firstStepsPreview ?? Deno.env.get("YAMAJI_N5_FIRST_STEPS_PREVIEW") === "true";
  const firstStepsRelease = options.firstStepsRelease ?? releaseEnabled();
  if (!id && req.method === "GET") return json({ courses: availability(firstStepsPreview || firstStepsRelease, true),
    firstSteps: firstStepsRelease || firstStepsPreview ? { level: "N5", title: "First Steps", available: true, courseId: firstStepsId } : undefined }, 200, cacheHeaders());
  const preview = options.curriculumPreview ?? (Deno.env.get("YAMAJI_N5_CURRICULUM_PREVIEW") === "true" || Deno.env.get("YAMAJI_N5_WRITING_PREVIEW") === "true");
  const speaking = id === "n5-speaking-preview";
  if (speaking && (!ctx.user || ctx.user.id !== Deno.env.get("YAMAJI_N5_PREVIEW_OWNER"))) return missing();
  const course = id && courseById(id, undefined, speaking || (id === firstStepsId ? firstStepsPreview || firstStepsRelease : preview));
  if (!course || extra) return missing();
  if (speaking && !root && req.method === "GET")
    return json({ ...courseRoadmap(course), playablePreview: true }, 200, { "Cache-Control": "private, no-store" });
  if (!root && req.method === "GET") return json(courseRoadmap(course.playablePreview && firstStepsRelease
    ? { ...course, earlyAccess: true, title: "First Steps" } : course), 200, cacheHeaders());
  if (root === "references" && runId && !action && req.method === "GET") {
    if (!course.chapters.some(chapter => chapter.lessons.some(lesson => lesson.id === runId))) return missing();
    return json({ data: referencesFor(course.id, runId, course.version) }, 200, speaking ? { "Cache-Control": "private, no-store" } : cacheHeaders());
  }
  if (root === "guide" && runId && !action && req.method === "GET") {
    const guide = lessonGuide(course, runId);
    return guide ? json(guide, 200, speaking ? { "Cache-Control": "private, no-store" } : cacheHeaders()) : missing();
  }
  if (!ctx.user) return problem(401, "AUTH_REQUIRED", "Sign in to save course progress.");
  const db = (options.database ?? privateClient)();
  const learner = ctx.user.id;
  if (root === "preferences" && !runId && course.level === "N5" && (!course.preview || course.playablePreview)) {
    if (req.method === "GET") {
      const settings = await preferences(db, learner);
      return json({ learnPace: settings.learnPace ?? "balanced", learnMinutes: settings.learnMinutes ?? 10 });
    }
    if (req.method === "PATCH") {
      const patch = await req.json().catch(() => null);
      if (!patch || !learnPaces.includes(patch.learnPace) || !learnDurations.includes(patch.learnMinutes))
        return problem(400, "INVALID_PREFERENCES", "Choose a learning pace and session length.");
      const settings = await savePreferences(db, learner, { learnPace: patch.learnPace, learnMinutes: patch.learnMinutes });
      return json({ learnPace: settings.learnPace, learnMinutes: settings.learnMinutes });
    }
  }
  if (root === "progress" && req.method === "GET" && !runId) return json(await progress(db, learner, course));
  if (root !== "runs") return missing();
  if (!runId && req.method === "POST") {
    const body = await req.json().catch(() => null);
    const state = await progress(db, learner, course);
    if (state.active) {
      const active = await loadRun(db, learner, state.active.id);
      return active ? json(await runView(db, learner, active)) : missing();
    }
    const target = typeof body?.target === "string" && permitted(course, state, body.target);
    if (!target) return problem(409, "COURSE_PREREQUISITE", "Complete the required lessons and checkpoint first.");
    const history = await db.from("course_runs").select("result", { count: "exact" }).eq("course_key", course.id).eq("learner_id", learner).eq("version", course.version)
      .eq("target", target.id).not("finished_at", "is", null).order("finished_at", { ascending: false }).limit(1);
    const recent = result<{ result: EvidenceSummary }[]>(history)[0]?.result;
    const definition = activities(course, target.id, target.kind, history.count ?? 0, recent?.passed ? undefined : recent);
    if (!definition?.bank.length) return missing();
    const timing = body?.timed === true && target.kind === "checkpoint" ? course.chapters.find(chapter => chapter.id === target.chapter)?.practiceMinutes : undefined;
    if (body?.timed === true && !timing) return problem(400, "COURSE_TIMING_UNAVAILABLE", "This assessment has no time limit option.");
    if (timing && definition.bank.some(item => item.question.audioExercise && !item.question.audioExercise.optional))
      return problem(400, "COURSE_AUDIO_UNTIMED", "Use the untimed assessment so you can pause if the audio is unavailable.");
    const settings = await preferences(db, learner);
    const prepared = definition.lesson && (!course.preview || course.playablePreview) ? await prepareLearnPlan(db, learner, course, target,
      definition.lesson, definition.bank, state, settings, recent?.passed ? undefined : recent, Date.now()) : undefined;
    const focusedRetry = course.playablePreview && !recent?.passed && !!recent?.needsWork.length;
    const priorCheckpoints = course.playablePreview && target.id === "checkpoint:first-conversations" && !focusedRetry
      ? result<CompletedRun[]>(await db.from("course_runs").select("target,kind,result,version").eq("course_key", course.id).eq("learner_id", learner)
        .eq("version", course.version).eq("kind", "checkpoint").not("finished_at", "is", null).order("finished_at", { ascending: false })) : [];
    const credit = new Set(priorCheckpoints.length ? sectionAssessmentCredit(course, definition.bank, priorCheckpoints) : []);
    const bank = prepared?.bank ?? (course.requireCurrentFinal && target.kind !== "lesson" ? randomOrder(definition.bank)
      : credit.size ? definition.bank.filter(item => !credit.has(item.objective)) : definition.bank);
    const blocks = course.playablePreview ? focusedRetry ? 0 : (definition.lesson?.blocks.filter(block => block.kind !== "speaking").length ?? 0)
      + Number(bank.some(item => item.beforeTeaching)) : definition.lesson?.blocks.length ?? 0;
    const start = { p_learner: learner, p_course: course.id, p_version: course.version, p_target: target.id, p_kind: target.kind,
      p_blocks: blocks, p_budget: bank.length, p_prefs: { ...settings, level: course.level, learnPlan: prepared?.plan,
        firstStepsCredit: credit.size ? [...credit] : undefined }, p_bank: bank };
    const id = result<string>(await (timing ? db.rpc("course_begin_timed", { ...start, p_minutes: timing }) : db.rpc("course_begin", start)));
    const run = await loadRun(db, learner, id);
    return run ? json(await runView(db, learner, run)) : missing();
  }
  if (!runId || !uuid.test(runId)) return missing();
  let run = await loadRun(db, learner, runId);
  if (!run || run.course_key !== course.id) return missing();
  if (req.method === "GET" && !action) return json(await runView(db, learner, run));
  if (req.method !== "POST" || run.finished_at) return run.finished_at ? json(await runView(db, learner, run)) : missing();
  const body = await req.json().catch(() => null);
  if (expired(run)) return json(await runView(db, learner, run));
  const early = course.playablePreview && run.kind === "lesson" && run.block_count > 0 && run.block_index === 0 &&
    course.chapters.some(chapter => chapter.lessons.some(lesson => lesson.id === run!.target && lesson.questions.some(item => item.beforeTeaching)));
  if (action === "next") {
    if (!early && run.block_index < run.block_count && Number.isInteger(body?.block)) {
      result(await db.rpc("course_advance_block", { p_learner: learner, p_run: run.id, p_expected: body.block }));
      run = await loadRun(db, learner, run.id) ?? run;
    }
    return json(await runView(db, learner, run, true, typeof body?.assignment === "string" ? body.assignment : undefined));
  }
  if (run.block_index < run.block_count && !early) return problem(409, "COURSE_INSTRUCTION", "Continue through the lesson material first.");
  if (action !== "answer" && action !== "skip" && action !== "hint") return missing();
  if (action === "answer" && run.kind !== "lesson" && body?.inputMode && body.inputMode !== "native")
    return problem(400, "INVALID_INPUT_MODE", "This assessment uses native text input.");
  const smart = result<SessionRow>(await db.from("smart_sessions").select(`${sessionFields},course_scope`).eq("id", run.smart_session)
    .eq("learner_id", learner).eq("course_scope", run.id).single());
  if (action === "hint") {
    if (!uuid.test(String(body?.assignment)) || !Number.isInteger(body?.seen) || body.seen < 0 || body.seen > 2) return problem(400, "INVALID_HINT", "No hint is available for this activity.");
    if (run.kind !== "lesson" || !smart.preferences.showHints) {
      const current = (await assignments(db, smart)).at(-1);
      if (current?.id !== body.assignment || !current?.snapshot.question.audioExercise?.optional) return problem(400, "INVALID_HINT", "No hint is available for this activity.");
    }
    result(await db.rpc("smart_hint", { p_learner: learner, p_session: smart.id, p_assignment: body.assignment, p_seen: body.seen }));
  } else {
    const reply = await submit(db, learner, smart, body, action, !!courseById(run.course_key, run.version)?.preview);
    if (reply.status === 410 && run.expires_at) return json(await runView(db, learner, run));
    if (!reply.ok) return reply;
  }
  return json(await runView(db, learner, run));
}
