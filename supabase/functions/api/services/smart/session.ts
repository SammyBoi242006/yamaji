import type { SupabaseClient } from "npm:@supabase/supabase-js@2";
import type { RequestContext } from "../../_shared/auth.ts";
import { json, problem } from "../../_shared/http.ts";
import { learningSubjects, type LearningLevel, type LearningSubject } from "../../../_shared/learning.ts";
import type { KanaInputMode, PlaybackRate, RatingName, SmartAnswer, SmartAssignment, SmartDashboard, SmartFeedback, SmartMode, SmartPreferences, SmartSession, SmartSummary } from "../../../_shared/smart.ts";
import { skillLabels } from "../../../_shared/smart.ts";
import { audioPracticeFor } from "../course/catalog.ts";
import { evaluate, type EvaluationAction, type SmartCandidate } from "./evaluation.ts";
import { noteCourseAssistance, resolveCourseResponse } from "./courseInput.ts";
import { budgetFor, masteryView, pickActivity, targetKey } from "./policy.ts";
import { buildCandidates, candidateKey } from "./questions.ts";
import { reviewTarget, scheduleReview, type StoredReview } from "./scheduling.ts";
import { assignments, attempts, learningData, ownedSession, preferencePatch, preferences, privateClient, result, sessionFields, smartLevels,
  type AssignmentRow, type AttemptRow, type LearningData, type SessionRow } from "./repository.ts";

const uuid = (value: unknown): value is string => typeof value === "string" && /^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/iu.test(value);
const notFound = () => problem(404, "LEARNING_NOT_FOUND", "This learning session or activity could not be found.");
const validRating = (value: unknown): value is RatingName => value === "Again" || value === "Hard" || value === "Good" || value === "Easy";
const modes: readonly SmartMode[] = ["smart", "diagnostic", "topic", "checkpoint"];

function recommendation(data: LearningData, now: number) {
  const measured = data.mastery.map(row => masteryView(row, now));
  const weak = measured.filter(row => row.attempts >= 2 && row.mastery < 56).sort((a, b) => a.mastery - b.mastery || b.attempts - a.attempts);
  const confusions = new Map<string, number>();
  for (const attempt of data.observations.filter(item => item.confusion && item.concept)) {
    const key = [attempt.concept!, attempt.confusion!].sort().join(" ↔ ");
    confusions.set(key, (confusions.get(key) ?? 0) + 1);
  }
  const pair = [...confusions].find(([, count]) => count >= 2);
  const focus = data.due ? { recommendation: "Review due material", reason: `${data.due} ${data.due === 1 ? "card is" : "cards are"} due for independent recall.` }
    : pair ? { recommendation: "Practice a recurring contrast", reason: "The same pair was confused in more than one graded attempt." }
    : weak.length ? { recommendation: `Revisit ${weak[0].title}`, reason: `${skillLabels[weak[0].skill]} is a good focus based on your recent answers.` }
    : { recommendation: "Build a balanced foundation", reason: "Yamaji will use your answers to choose what to review or introduce next." };
  return { ...focus, weak: weak.slice(0, 8), mastered: measured.filter(row => row.state === "Mastered").length };
}

export function presentActivity(row: AssignmentRow, prefs: SmartPreferences, mode: SmartMode, feedback?: SmartFeedback): SmartAssignment {
  const { question, hints } = row.snapshot;
  const { template: _template, concept: _concept, title: _title, support, ...display } = question;
  const optionalAudio = question.audioExercise?.optional;
  return { id: row.id, question: { ...display, support: prefs.showReadings ? support : undefined }, reason: row.reason, corrective: row.corrective,
    hints: hints.slice(0, row.hint_count), hintAvailable: (optionalAudio || prefs.showHints && mode !== "diagnostic") && row.hint_count < Math.min(3, hints.length), feedback };
}

async function sessionView(db: SupabaseClient, learner: string, row: SessionRow): Promise<SmartSession> {
  const list = await assignments(db, row);
  const answers = await attempts(db, learner, list);
  const state = { id: row.id, mode: row.mode, status: row.status, budget: row.budget, completed: answers.length };
  if (row.status === "active") {
    const latest = list.at(-1);
    return { ...state, activity: latest && presentActivity(latest, row.preferences, row.mode, answers.find(a => a.assignment_id === latest.id)?.evaluation) };
  }
  const totals = (values: AttemptRow[]) => ({ correct: values.filter(item => item.status === "correct").length,
    count: values.filter(item => ["correct", "partially_correct", "incorrect"].includes(item.status)).length });
  const data = await learningData(db, learner, Date.now());
  const summary: SmartSummary = {
    attempted: answers.filter(item => item.status !== "skipped").length, correct: totals(answers).correct,
    partial: answers.filter(item => item.status === "partially_correct").length, skipped: answers.filter(item => item.status === "skipped").length,
    ungraded: answers.filter(item => item.status === "uncertain" || item.status === "invalid_question").length,
    newItems: list.filter(item => item.introduced && item.answered_at).length,
    assisted: totals(answers.filter(item => item.assistance > 0 || list.some(a => a.id === item.assignment_id && a.corrective))),
    independent: totals(answers.filter(item => item.assistance === 0 && !list.some(a => a.id === item.assignment_id && a.corrective))),
    reviewed: answers.filter(item => list.find(assignment => assignment.id === item.assignment_id)?.reason === "due_review" && item.evaluation.item).length,
    due: data.due, skills: [...new Set(answers.flatMap(item => item.evaluation.demonstrated))], recommendation: recommendation(data, Date.now()).recommendation,
  };
  return { ...state, summary };
}

async function identifyNext(db: SupabaseClient, learner: string, row: SessionRow) {
  const list = await assignments(db, row);
  if (list.at(-1)?.answered_at === null) return row;
  const now = Date.now();
  const data = await learningData(db, learner, now, row.bank);
  const due = data.reviews.filter(card => row.preferences.subjects.includes(card.snapshot.question.subject) && card.snapshot.question.level === row.preferences.level);
  const bank = [...new Map([...row.bank, ...(row.mode === "smart" ? due.map(card => card.snapshot) : [])].map(candidate => [candidateKey(candidate), candidate])).values()];
  for (const review of due) data.known.add(review.concept);
  const selected = pickActivity({ bank, seen: list, observations: data.observations, mastery: data.mastery, reviews: due,
    overdueCount: due.length >= row.budget ? Math.max(due.length, data.due) : due.length, known: data.known, newToday: data.today,
    preferences: row.preferences, mode: row.mode, budget: row.budget, now, seed: row.id });
  const assign = (choice?: typeof selected) => db.rpc("smart_assign", {
    p_learner: learner, p_session: row.id, p_snapshot: choice?.candidate ?? null, p_key: choice ? candidateKey(choice.candidate) : null,
    p_reason: choice?.reason ?? null, p_corrective: choice?.corrective ?? false,
  });
  const action = result<{ outcome: string }>(await assign(selected));
  if (action.outcome === "limit") {
    const existing = pickActivity({ bank, seen: list, observations: data.observations, mastery: data.mastery, reviews: due,
      overdueCount: due.length, known: data.known, newToday: row.preferences.newLimit,
      preferences: row.preferences, mode: row.mode, budget: row.budget, now, seed: row.id });
    result(await assign(existing));
  }
  return await ownedSession(db, learner, row.id) ?? row;
}

async function start(db: SupabaseClient, ctx: RequestContext, learner: string, input: unknown) {
  if (!input || typeof input !== "object" || Array.isArray(input)) return problem(400, "INVALID_LEARNING_MODE", "Provide session settings as an object.");
  const body = input as { mode?: SmartMode; subject?: LearningSubject; level?: LearningLevel } | null;
  const mode = body?.mode ?? "smart";
  if (!modes.includes(mode) || (body?.subject !== undefined && !learningSubjects.includes(body.subject)) ||
      (body?.level !== undefined && !smartLevels.includes(body.level))) return problem(400, "INVALID_LEARNING_MODE", "Choose a valid learning activity and level.");
  const active = await ownedSession(db, learner);
  if (active) return json(await sessionView(db, learner, active));
  const [saved, data] = await Promise.all([preferences(db, learner), learningData(db, learner, Date.now())]);
  const config: SmartPreferences = { ...saved, level: body?.level ?? saved.level, subjects: body?.subject ? [body.subject] : saved.subjects };
  const levels = [config.level];
  if (mode === "diagnostic" && config.level !== "N5") levels.unshift(smartLevels[smartLevels.indexOf(config.level) - 1]);
  const catalog = config.subjects.filter(item => item !== "Reading");
  const requested = [...new Set([...data.reviews.map(item => item.concept), ...data.observations.filter(item => item.status === "incorrect").flatMap(item => item.concept ? [item.concept] : [])])].slice(0, 35);
  const material = catalog.length ? result<Parameters<typeof buildCandidates>[0]>(await ctx.db.rpc("sample_learning_material", {
    requested_subjects: catalog, requested_levels: levels, question_count: 65, focus_keys: requested,
  })) : [];
  const weak = new Set(data.mastery.filter(item => item.attempts >= 2 && masteryView(item, Date.now()).mastery < 55)
    .map(item => targetKey(item.concept, item.skill)));
  const targetedAudio = mode === "smart" ? audioPracticeFor(config.level, weak).filter(item => config.subjects.includes(item.question.subject)) : [];
  const bank = [...buildCandidates(material, config, levels), ...targetedAudio];
  if (!bank.length) return problem(409, "NO_ACTIVITIES", "There are no validated activities for this selection yet.");
  const entry = await db.from("smart_sessions").insert({ learner_id: learner, mode, preferences: config, bank,
    budget: mode === "diagnostic" ? 8 : Math.min(budgetFor(config.sessionMinutes), budgetFor(config.dailyMinutes)) }).select(sessionFields).single();
  const row = entry.error?.code === "23505" ? await ownedSession(db, learner) : result<SessionRow>(entry);
  if (!row) return problem(409, "SESSION_CHANGED", "Try starting the session again.");
  return json(await sessionView(db, learner, await identifyNext(db, learner, row)));
}

function checkedAnswer(body: unknown): { assignment: string; requestId: string; answer: SmartAnswer | null; playbackRate?: PlaybackRate;
  playbackCount?: number; inputMode: KanaInputMode; override?: { rating: RatingName; reason: string } } | null {
  if (!body || typeof body !== "object") return null;
  const input = body as Record<string, unknown>;
  if (!uuid(input.assignment) || !uuid(input.requestId)) return null;
  const answer = input.answer ?? null;
  if (answer !== null && !(typeof answer === "string" && answer.length <= 240) &&
    !(Array.isArray(answer) && answer.length <= 16 && answer.every(item => typeof item === "string" && item.length <= 4))) return null;
  const override = input.override as { rating?: unknown; reason?: unknown } | undefined;
  const playbackRate = input.playbackRate;
  const playbackCount = input.playbackCount;
  const inputMode = input.inputMode ?? "native";
  if (inputMode !== "native" && inputMode !== "romaji-hiragana" && inputMode !== "romaji-katakana" && inputMode !== "kana-keys") return null;
  if (playbackCount !== undefined && (typeof playbackCount !== "number" || !Number.isSafeInteger(playbackCount) || playbackCount < 0 || playbackCount > 1000)) return null;
  if (playbackRate !== undefined && playbackRate !== 0.5 && playbackRate !== 0.75 && playbackRate !== 1) return null;
  if (override !== undefined && (!override || !validRating(override.rating) || typeof override.reason !== "string" || !override.reason.trim() || override.reason.length > 100)) return null;
  return { assignment: input.assignment, requestId: input.requestId, answer: answer as SmartAnswer | null, playbackRate, playbackCount, inputMode,
    override: override as { rating: RatingName; reason: string } | undefined };
}

export async function submit(db: SupabaseClient, learner: string, row: SessionRow, body: unknown, action: EvaluationAction, preview = false) {
  const input = checkedAnswer(body);
  if (!input || (action === "reveal" && row.mode === "diagnostic")) return problem(400, "INVALID_ATTEMPT", "Provide a valid activity and answer.");
  for (let retry = 0; retry < 2; retry++) {
    const assignment = result<AssignmentRow | null>(await db.from("smart_assignments").select("*")
      .eq("session_id", row.id).eq("id", input.assignment).maybeSingle());
    if (!assignment) return notFound();
    if (assignment.answered_at) return row.course_scope ? json({ saved: true }) : json(await sessionView(db, learner, await ownedSession(db, learner, row.id) ?? row));
    const question = assignment.snapshot.question;
    const audio = question.audioExercise;
    const inputMode = action === "answer" ? input.inputMode : "native";
    if (row.course_scope && action === "skip" && audio && !audio.optional)
      return problem(400, "COURSE_AUDIO_REQUIRED", "Pause and return when the assigned audio is available.");
    if (!row.course_scope && inputMode !== "native") return problem(400, "INVALID_INPUT_MODE", "This question uses native text input.");
    if (action === "answer" && audio &&
      (input.playbackRate !== undefined && audio.rates?.length && !audio.rates.includes(input.playbackRate) ||
        audio.maxPlays !== undefined && (input.playbackCount === undefined || input.playbackCount > audio.maxPlays))) {
      return problem(400, "AUDIO_POLICY", "Use the audio controls provided for this question.");
    }
    if (action === "answer" && assignment.snapshot.question.audioExercise && input.playbackRate === undefined && assignment.hint_count === 0) {
      return problem(400, "AUDIO_REQUIRED", "Play the audio or use the transcript before answering.");
    }
    const inputAnswer = resolveCourseResponse(question, input.answer, inputMode);
    if (!inputAnswer) return problem(400, "INVALID_INPUT_MODE", "Complete your kana input or use your device keyboard.");
    const candidate = preview && !assignment.snapshot.previewPractice ? { ...assignment.snapshot, previewPractice: true } : assignment.snapshot;
    const answer = evaluate(candidate, action === "answer" ? inputAnswer.answer : null, action, assignment.hint_count, assignment.corrective, input.playbackRate);
    if (!answer) return problem(400, "INVALID_ANSWER", "Enter an answer in the requested format or skip the activity.");
    if (row.course_scope && action === "answer") noteCourseAssistance(answer, question, inputMode, input.playbackCount);
    if (answer.feedback.educational) {
      answer.feedback.educational.attemptId = assignment.id;
      answer.feedback.educational.environment = candidate.previewPractice ? "preview" : "production";
    }
    if (preview) { answer.evidence = []; answer.confusion = undefined; }
    const target = inputAnswer.assisted ? null : reviewTarget(candidate, answer, assignment.hint_count, assignment.corrective, action === "reveal");
    const previous = target ? result<StoredReview | null>(await db.from("smart_reviews").select("schedule,revision,due_at,retention")
      .eq("learner_id", learner).eq("concept", assignment.concept).eq("skill", target).maybeSingle()) : null;
    const event = target && row.mode !== "diagnostic" ? scheduleReview(target, previous, answer, assignment.hint_count, Date.now(), input.override) : null;
    if (event) answer.feedback.item = { concept: assignment.concept, skill: event.skill, due: event.due, automatic: event.automatic, final: event.final };
    const response = await db.rpc("smart_commit", {
      p_learner: learner, p_session: row.id, p_assignment: assignment.id, p_request: input.requestId,
      p_hint: assignment.hint_count, p_result: answer.feedback, p_evidence: answer.evidence, p_review: event, p_confusion: answer.confusion ?? null,
    });
    if (response.error?.code === "P7170") return problem(410, "COURSE_TIME_ENDED", "This timed assessment has ended.");
    const committed = result<{ outcome: string }>(response);
    if (committed.outcome === "stale") continue;
    if (committed.outcome === "not_found") return notFound();
    if (committed.outcome === "closed" || committed.outcome === "request_conflict") return problem(409, "SESSION_CHANGED", "Refresh this session and try again.");
    return row.course_scope ? json({ saved: true }) : json(await sessionView(db, learner, await ownedSession(db, learner, row.id) ?? row));
  }
  return problem(409, "ATTEMPT_CHANGED", "The activity changed. Refresh before submitting again.");
}

export async function smartController(req: Request, ctx: RequestContext, path: string): Promise<Response | null> {
  if (!ctx.user) return problem(401, "AUTH_REQUIRED", "Sign in to use Smart Learning.");
  const db = privateClient();
  const learner = ctx.user.id;
  const [, root, id, action, extra] = path.split("/").filter(Boolean);
  if (extra) return null;
  if ((!root || root === "recommendations" && !id) && req.method === "GET") {
    const [config, data, active] = await Promise.all([preferences(db, learner), learningData(db, learner, Date.now()), ownedSession(db, learner)]);
    return json({ ...recommendation(data, Date.now()), preferences: config, due: data.due, today: data.today, active: active?.id } satisfies SmartDashboard);
  }
  if (root === "preferences" && !id && req.method === "PATCH") {
    const patch = preferencePatch(await req.json().catch(() => null));
    if (!patch) return problem(400, "INVALID_PREFERENCES", "Check the selected learning preferences.");
    const config = { ...await preferences(db, learner), ...patch };
    result(await db.from("smart_preferences").upsert({ learner_id: learner, settings: config }));
    return json(config);
  }
  if (root === "mastery" && !id && req.method === "GET") {
    const data = await learningData(db, learner, Date.now());
    const due = new Map(data.reviews.map(card => [targetKey(card.concept, card.skill), card.due_at]));
    return json({ data: data.mastery.map(row => masteryView(row, Date.now(), due.get(targetKey(row.concept, row.skill)))) });
  }
  if (root === "reviews" && !id && req.method === "GET") {
    const cards = result<{ concept: string; skill: string; due_at: string }[]>(await db.from("smart_reviews").select("concept,skill,due_at")
      .eq("learner_id", learner).order("due_at").limit(100));
    return json({ data: cards });
  }
  if (root === "weaknesses" && !id && req.method === "GET") {
    const data = await learningData(db, learner, Date.now());
    const recurring = new Map<string, { error: string; occurrences: number; first: string; last: string; concept?: string; confusedWith?: string }>();
    for (const attempt of data.recent.filter(attempt => attempt.status === "incorrect" && !attempt.evaluation.audio?.assisted)) for (const code of attempt.error_codes) {
      const key = [code, attempt.smart_assignments?.concept, attempt.confusion].join("|");
      const old = recurring.get(key) ?? { error: code, occurrences: 0, first: attempt.submitted_at, last: attempt.submitted_at,
        concept: attempt.smart_assignments?.concept, confusedWith: attempt.confusion ?? undefined };
      old.occurrences++;
      old.first = attempt.submitted_at;
      recurring.set(key, old);
    }
    return json({ data: [...recurring.values()].map(item => ({ ...item, confidence: item.occurrences >= 3 ? "recurring" : "preliminary" })) });
  }
  if (root === "history" && !id && req.method === "GET") {
    const offset = Number(new URL(req.url).searchParams.get("offset") ?? 0);
    if (!Number.isSafeInteger(offset) || offset < 0 || offset > 100_000) return problem(400, "INVALID_OFFSET", "Use a valid history offset.");
    return json({ data: result(await db.from("smart_sessions").select("id,mode,status,budget,created_at,completed_at")
      .eq("learner_id", learner).eq("status", "complete").is("course_scope", null).order("created_at", { ascending: false }).range(offset, offset + 19)) });
  }
  if ((root === "sessions" || root === "assessments") && !id && req.method === "POST") return start(db, ctx, learner, await req.json().catch(() => null));
  if (root !== "sessions" || !uuid(id)) return null;
  const row = await ownedSession(db, learner, id);
  if (!row) return notFound();
  if (!action && req.method === "GET") return json(await sessionView(db, learner, row));
  if (action === "next" && req.method === "POST") return json(await sessionView(db, learner, row.status === "active" ? await identifyNext(db, learner, row) : row));
  if (action === "complete" && req.method === "POST") {
    result(await db.rpc("smart_complete", { p_learner: learner, p_session: id }));
    return json(await sessionView(db, learner, await ownedSession(db, learner, id) ?? row));
  }
  if (req.method !== "POST") return null;
  const body = await req.json().catch(() => null);
  if (action === "hint") {
    if (!uuid(body?.assignment) || !Number.isInteger(body?.seen) || body.seen < 0 || body.seen > 2) return problem(400, "INVALID_HINT", "A hint is unavailable for this activity.");
    if (!row.preferences.showHints) {
      const current = (await assignments(db, row)).at(-1);
      if (current?.id !== body.assignment || !current?.snapshot.question.audioExercise?.optional) return problem(400, "INVALID_HINT", "A hint is unavailable for this activity.");
    }
    result(await db.rpc("smart_hint", { p_learner: learner, p_session: id, p_assignment: body.assignment, p_seen: body.seen }));
    return json(await sessionView(db, learner, row));
  }
  if (action === "answer" || action === "skip" || action === "reveal" || action === "report") return submit(db, learner, row, body, action);
  return null;
}
