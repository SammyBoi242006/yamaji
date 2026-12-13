import type { AssessmentIntent } from "../../../_shared/education.ts";
import type { EvidenceSummary, LessonBlock } from "../../../_shared/course.ts";
import type { LearnPace, LearnReason, LearnRecommendation, LearnSummary } from "../../../_shared/learn.ts";
import type { Skill, SmartPreferences } from "../../../_shared/smart.ts";
import { diagnose, dimensionFor, evidenceKey, evidenceWindow, knowledge, preferredDifficulty, uniqueObservations, type LearnObservation } from "../smart/learnEvidence.ts";
import { targetKey } from "../smart/policy.ts";
import { assessmentAudioAllowed } from "./audioPolicy.ts";
import { soundConcept, soundReadings } from "./firstSteps/sectionSounds.ts";
import type { CourseQuestion } from "./model.ts";

export const adaptivePolicy = {
  history: 96, repairPerConcept: 2, extras: { comfortable: 1, balanced: 2, intensive: 3 },
  reviewShare: 0.15, maxReviews: 2, regularBudget: 24, duration: 10,
  weights: { core: 50, extra: 22, focus: 12, due: 25, pattern: 20, mistake: 11, modality: 6, strong: 9,
    difficulty: 3, adjacent: 10, sameFormat: 3, family: 3, recent: 7, guided: 20 },
} as const;
export type LearnDue = { concept: string; skill: Skill; due_at: string };
export type LearnPlan = {
  version: 1; course: string; edition: number; node: string; unit?: string;
  environment: "preview" | "production"; pace: LearnPace; minutes: number;
  history: LearnObservation[]; due: LearnDue[]; introduced: string[];
  required: string[]; focus: string[]; optionalLimit: number;
};
export type LearnSeen = { id: string; candidate_key: string; reason: string; snapshot: CourseQuestion };

const messages: Record<LearnReason, string> = {
  resume: "Continue from your saved position.",
  instruction: "Start with the next teaching activity.",
  curriculum: "Continue with the next objective in this unit.",
  reassessment: "Practise the objectives that still need evidence.",
  due_review: "Recall something you learned earlier while it is due for review.",
  reinforcement: "Try another example of the same skill.",
  repeated_pattern: "Practise a contrast that has come up more than once.",
  modality_gap: "Practise this skill in a format you have used less often.",
  advance_difficulty: "Try a more demanding example of a skill you have demonstrated.",
  bank_exhausted: "Some objectives still need practice. Your demonstrated skills are saved.",
};
export const recommendationFor = (reason: LearnReason): LearnRecommendation => ({ reason, message: messages[reason] });
export const reviewLimit = (minutes: number) => Math.min(adaptivePolicy.maxReviews, Math.max(1, Math.round(minutes * adaptivePolicy.reviewShare)));
const core = (item: CourseQuestion) => !item.reserve && !item.courseReview && item.role !== "repair";
const keyFor = (item: CourseQuestion) => {
  const dimension = dimensionFor(item);
  return dimension ? evidenceKey(item.question.concept, dimension) : undefined;
};

export function makeLearnPlan(course: { id: string; version: number; preview?: boolean }, node: string, unit: string | undefined,
  bank: CourseQuestion[], settings: SmartPreferences, history: LearnObservation[], due: LearnDue[], introduced: string[], prior?: EvidenceSummary): LearnPlan {
  const pace = settings.learnPace ?? "balanced";
  const minutes = settings.learnMinutes ?? Math.max(5, settings.sessionMinutes || adaptivePolicy.duration);
  const concepts = new Set(bank.map(item => item.question.concept));
  return { version: 1, course: course.id, edition: course.version, node, unit, environment: course.preview ? "preview" : "production",
    pace, minutes, history: uniqueObservations(history.filter(row => concepts.has(row.concept))).slice(-adaptivePolicy.history),
    due: course.preview || !settings.prioritizeReviews ? [] : due.filter(row => concepts.has(row.concept)), introduced,
    required: [...new Set(bank.filter(core).map(item => item.objective))], focus: prior?.needsWork ?? [],
    optionalLimit: Math.min(adaptivePolicy.extras[pace], minutes <= 5 ? 1 : minutes <= 10 ? 2 : 3) };
}

function eligible(item: CourseQuestion, plan: LearnPlan, early: boolean, seen: Set<string>) {
  if (seen.has(item.question.template)) return "answered_or_assigned";
  if (!!item.beforeTeaching !== early) return "instruction_order";
  if (!!item.previewPractice !== (plan.environment === "preview")) return "content_environment";
  if (plan.environment === "production" && item.education && !("legacy" in item.education) && item.education.publication.state !== "published")
    return "unpublished";
  if (!item.objective || item.question.level !== "N5" || !item.question.template || !item.policy.explanation || !["choice", "text", "order"].includes(item.question.input))
    return "invalid_policy";
  const intent = dimensionFor(item);
  if (intent && ["auditory_recognition", "listening_comprehension", "dictation"].includes(intent) && !item.question.audioExercise) return "audio_unavailable";
  if (item.question.audioExercise && !item.question.audioExercise.optional && !assessmentAudioAllowed(item.question.audioExercise)) return "audio_unavailable";
  if (item.prerequisites?.some(concept => !plan.introduced.includes(concept))) return "prerequisite";
}

export function chooseLearnActivity(bank: CourseQuestion[], plan: LearnPlan, seen: LearnSeen[], encountered: LearnObservation[],
  early = false, now = Date.now()) {
  const seenIds = new Set(seen.map(row => row.candidate_key));
  const rejected: Record<string, number> = {};
  const candidates = bank.filter(item => {
    const reason = eligible(item, plan, early, seenIds);
    if (reason) rejected[reason] = (rejected[reason] ?? 0) + 1;
    return !reason;
  });
  const all = uniqueObservations([...plan.history, ...encountered]);
  const local = uniqueObservations(encountered);
  const patterns = diagnose(all).filter(row => row.state === "repeated_pattern" || row.state === "strongly_supported");
  const historyFor = (item: CourseQuestion) => all.filter(row => evidenceKey(row.concept, row.dimension) === keyFor(item));
  const due = new Map(plan.due.filter(row => Date.parse(row.due_at) <= now).map(row => [targetKey(row.concept, row.skill), Date.parse(row.due_at)]));
  const recent = seen.at(-1)?.snapshot;
  const extraCount = seen.filter(row => !core(row.snapshot)).length;
  const dueCount = seen.filter(row => row.reason === "due_review").length;
  const trace = { eligible: candidates.length, rejected, state: "not_introduced", difficulty: 2, pending: plan.required.filter(goal =>
    !local.some(row => row.correct && row.mode !== "assisted" && bank.some(item => item.objective === goal && item.question.template === row.question))) };
  const rank = candidates.flatMap(item => {
    const q = item.question;
    const history = historyFor(item);
    const knowledgeState = knowledge(history, plan.introduced.includes(q.concept));
    const relevant = history.filter(row => row.mode !== "assisted").at(-1);
    const priorPattern = patterns.some(row => row.concept === q.concept && row.dimension === dimensionFor(item));
    const miss = relevant && !relevant.correct;
    const reviewAt = due.get(targetKey(q.concept, q.skill));
    const guided = all.some(row => row.question === q.template && row.revealed && now - row.time < evidenceWindow.delayedMs);
    const review = !guided && reviewAt !== undefined && q.input === "text" && !q.audioExercise?.optional && dueCount < reviewLimit(plan.minutes);
    const extra = !core(item);
    if (extra && (early || extraCount >= plan.optionalLimit || q.previewAudio ||
        seen.filter(row => !core(row.snapshot) && row.snapshot.question.concept === q.concept).length >= adaptivePolicy.repairPerConcept)) return [];
    if (extra && (local.at(-1)?.concept === q.concept && candidates.some(other => core(other) && other.question.concept !== q.concept) ||
        all.slice(-8).some(row => row.question === q.template))) return [];
    if (extra && (item.courseReview ? !review : !miss && !priorPattern && !(plan.pace === "intensive" && knowledgeState.state === "demonstrated"
      && q.difficulty >= 3))) return [];
    const baseline = plan.pace === "comfortable" ? 1 : plan.pace === "intensive" ? 3 : 2;
    const difficulty = preferredDifficulty(history, baseline);
    const sameFamily = item.education && all.slice(-5).filter(row => row.family === item.education!.family).length || 0;
    const sameFormat = recent && q.input === recent.question.input;
    const isReassessment = plan.focus.includes(item.objective);
    const modalityGap = !history.length && all.some(row => row.concept === q.concept && row.correct && row.mode !== "assisted");
    const reason: LearnReason = early ? "curriculum" : review ? "due_review" : isReassessment ? "reassessment"
      : priorPattern ? "repeated_pattern" : extra && miss ? "reinforcement" : extra ? "advance_difficulty"
      : modalityGap ? "modality_gap" : "curriculum";
    // Keep core coverage ahead of elective stretch activities and bound review/repair. Required items are never removed for difficulty.
    const w = adaptivePolicy.weights;
    const rank = (extra ? w.extra : w.core) + (isReassessment ? w.focus : 0)
      + (review ? w.due + Math.min(5, (now - reviewAt!) / evidenceWindow.delayedMs) : 0)
      + (priorPattern ? w.pattern : miss ? w.mistake : 0) + (modalityGap ? w.modality : 0)
      + (knowledgeState.state === "strong" ? -w.strong : 0) - Math.abs(difficulty - q.difficulty) * w.difficulty
      - (recent?.question.concept === q.concept ? w.adjacent : 0) - (sameFormat ? w.sameFormat : 0) - sameFamily * w.family
      - (all.slice(-10).some(row => row.question === q.template) ? w.recent : 0) - (guided ? w.guided : 0);
    return [{ item, reason, rank, difficulty, state: knowledgeState.state, guided }];
  });
  // Preserve authored quick retrieval and deterministic ordering at equal rank.
  const selected = early ? rank[0] : rank.sort((a, b) => b.rank - a.rank)[0];
  return { candidate: selected?.item, reason: selected?.reason ?? "bank_exhausted" as const, guided: selected?.guided ?? false,
    trace: selected ? { ...trace, state: selected.state, difficulty: selected.difficulty } : trace };
}

export function compareMistake(current: LearnObservation | undefined, records: LearnObservation[], blocks: LessonBlock[]): LessonBlock | undefined {
  if (!current?.confusedWith || current.correct) return;
  if (!diagnose(records).some(row => row.concept === current.concept && row.confusedWith === current.confusedWith &&
      row.dimension === current.dimension && ["repeated_pattern", "strongly_supported"].includes(row.state))) return;
  const glyphs = [...soundReadings.keys()].filter(glyph => [current.concept, current.confusedWith].includes(soundConcept(glyph)));
  if (glyphs.length !== 2) return;
  const comparison = blocks.find(block => block.kind === "sound-comparison" && glyphs.every(glyph => block.cards.some(card => card.text === glyph)));
  if (comparison?.kind !== "sound-comparison") return;
  return { ...comparison, cards: comparison.cards.filter(card => glyphs.some(glyph => glyph === card.text)) };
}

export function learnSummary(observations: LearnObservation[], history: LearnObservation[], seen: LearnSeen[], needsWork: string[]): LearnSummary {
  const records = uniqueObservations(observations);
  const passed = records.filter(row => row.correct);
  const delayed = passed.filter(row => row.mode !== "assisted" && history.some(prior => prior.correct && prior.mode !== "assisted" &&
    evidenceKey(prior.concept, prior.dimension) === evidenceKey(row.concept, row.dimension) &&
    row.session !== prior.session && row.time - prior.time >= evidenceWindow.delayedMs)).length;
  const repeated = diagnose([...history, ...records]).some(row => ["repeated_pattern", "strongly_supported"].includes(row.state) &&
    records.some(record => row.mistakes.includes(record.id)));
  return { independent: passed.filter(row => row.mode === "independent").length, recognition: passed.filter(row => row.mode === "recognition").length,
    assisted: passed.filter(row => row.mode === "assisted").length, delayed, additional: seen.filter(row => !core(row.snapshot)).length,
    reviewed: seen.filter(row => row.reason === "due_review" && records.some(item => item.id === row.id)).length,
    focus: needsWork.length ? recommendationFor(repeated ? "repeated_pattern" : "bank_exhausted") : undefined };
}

export function applicableDimensions(bank: CourseQuestion[]) {
  const result = new Map<string, Set<AssessmentIntent>>();
  for (const candidate of bank) {
    const dimension = dimensionFor(candidate);
    if (!dimension) continue;
    const concept = candidate.question.concept;
    const applicable = result.get(concept) ?? new Set();
    applicable.add(dimension);
    result.set(concept, applicable);
  }
  return result;
}
