import type { MasteryView, Skill, SmartMode, SmartPreferences } from "../../../_shared/smart.ts";
import { candidateKey } from "./questions.ts";
import type { SmartCandidate } from "./evaluation.ts";

export type MasteryRow = { concept: string; skill: Skill; title: string; positive: number; negative: number; attempts: number;
  successes: number; independent: number; assisted: number; delayed: number; contexts: string[]; updated_at: string };
export type ScheduleCandidate = { concept: string; skill: Skill; due_at: string; snapshot: SmartCandidate };
export type Seen = { candidate_key: string; concept: string; skill: Skill; sequence: number; reason: string; corrective: boolean };
export type Observation = { status: string; errors: string[]; concept?: string; skill?: Skill; confusion?: string | null; assistance: number };
export const targetKey = (concept: string, skill: Skill) => `${concept}|${skill}`;
const day = 86_400_000;
export const learningPolicy = { reviewShare: 0.4, weakShare: 0.25, contextShare: 0.1, newShare: 0.25, maxBudget: 24, minBudget: 4, recallTarget: 0.9, historyDays: 90, evidencePrior: 0.5 } as const;

export function masteryView(row: MasteryRow, now: number, due?: string): MasteryView {
  const decay = Math.pow(0.5, Math.max(0, now - Date.parse(row.updated_at)) / (learningPolicy.historyDays * day));
  const positive = row.positive * decay;
  const negative = row.negative * decay;
  const total = positive + negative;
  const mastery = Math.round(100 * (positive + learningPolicy.evidencePrior) / (total + 2 * learningPolicy.evidencePrior));
  const confidence = Math.round(100 * (1 - Math.exp(-total / 3)) * Math.min(1, 0.65 + row.contexts.length * 0.175));
  const state = mastery >= 85 && row.independent >= 3 && row.delayed >= 1 && row.contexts.length >= 2 && confidence >= 70
    ? "Mastered" : mastery >= 70 ? "Proficient" : mastery >= 50 ? "Familiar" : mastery >= 25 ? "Developing" : "Learning";
  return { concept: row.concept, title: row.title, skill: row.skill, mastery, confidence, attempts: row.attempts, state, due };
}

export function budgetFor(minutes: number) {
  return Math.min(learningPolicy.maxBudget, Math.max(learningPolicy.minBudget, Math.round(minutes * 1.2)));
}

type Planner = {
  bank: SmartCandidate[]; seen: Seen[]; observations: Observation[]; mastery: MasteryRow[];
  reviews: ScheduleCandidate[]; overdueCount: number;
  known: Set<string>; newToday: number; preferences: SmartPreferences; mode: SmartMode; budget: number; now: number; seed: string;
};
type Selection = { candidate: SmartCandidate; reason: string; corrective: boolean };

function tie(seed: string, value: string) {
  let hash = 2166136261;
  for (const char of seed + value) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619);
  return (hash >>> 0) / 4294967296;
}

export function pickActivity(p: Planner): Selection | undefined {
  if (p.seen.length >= p.budget) return;
  const seenKeys = new Set(p.seen.map(row => row.candidate_key));
  const last = p.seen.at(-1);
  const valid = p.bank.filter(candidate => !seenKeys.has(candidateKey(candidate)));
  const recurring = new Map<string, number>();
  for (const obs of p.observations.filter(obs => obs.status === "incorrect")) {
    if (obs.concept && obs.skill) recurring.set(targetKey(obs.concept, obs.skill), 1 + (recurring.get(targetKey(obs.concept, obs.skill)) ?? 0));
  }
  const latest = p.observations[0];
  if (p.mode === "smart" && latest?.status === "incorrect" && !last?.corrective) {
    const correction = valid.find(candidate => candidate.remediationFor && latest.errors.includes(candidate.remediationFor));
    if (correction) return { candidate: correction, reason: "corrective_contrast", corrective: true };
  }

  const due = new Map(p.reviews.map(row => [targetKey(row.concept, row.skill), Date.parse(row.due_at)]));
  const mastery = new Map(p.mastery.map(row => [targetKey(row.concept, row.skill), masteryView(row, p.now)]));
  const independent = p.observations.filter(obs => !obs.assistance && ["correct", "incorrect"].includes(obs.status));
  const success = independent.filter(obs => obs.status === "correct").length;
  const targetDifficulty = independent.length >= 5 && success / independent.length >= 0.8 ? 4 : independent.length >= 3 && success / independent.length < 0.5 ? 1 : 2;
  const backlog = p.overdueCount >= p.budget;
  const allowance = p.mode !== "smart" ? p.budget : Math.max(0, p.preferences.newLimit - p.newToday);
  const newQuota = backlog && p.preferences.prioritizeReviews ? Math.floor(p.budget * 0.1) : Math.max(1, Math.ceil(p.budget * learningPolicy.newShare));
  const requested = p.seen.reduce<Record<string, number>>((counts, row) => ({ ...counts, [row.reason]: (counts[row.reason] ?? 0) + 1 }), {});
  const pool = valid.filter(candidate => !candidate.remediationFor).flatMap(candidate => {
    const { question: q } = candidate;
    const isNew = !p.known.has(q.concept);
    if (isNew && !allowance) return [];
    // Prevent adjacent repetitions even when another template is available for the same item.
    if (last?.concept === q.concept && valid.some(item => item.question.concept !== q.concept && !item.remediationFor && (allowance > 0 || p.known.has(item.question.concept)))) return [];
    const key = targetKey(q.concept, q.skill);
    const dueAt = due.get(key);
    const measured = mastery.get(key);
    const repeats = recurring.get(key) ?? 0;
    const weak = repeats >= 2 || (measured && measured.attempts >= 2 && measured.mastery < 55);
    const review = dueAt !== undefined && dueAt <= p.now;
    const context = q.skill === "contextual" || q.skill === "comprehension";
    let reason = isNew ? "new_item" : context ? "context" : "practice";
    let priority = isNew ? ((requested.new_item ?? 0) < newQuota ? 0.42 : 0.10) : 0.32;
    if (p.mode === "diagnostic") {
      reason = "placement";
      priority = 0.7 - p.seen.filter(row => row.skill === q.skill).length * 0.22;
    } else if (review && p.preferences.prioritizeReviews) {
      reason = "due_review";
      priority = (requested.due_review ?? 0) < Math.ceil(p.budget * (backlog ? 0.75 : learningPolicy.reviewShare)) ? 0.85 : 0.42;
      priority += Math.min(0.18, (p.now - dueAt) / (7 * day) * 0.18);
    } else if (weak) {
      reason = "weak_skill";
      priority = (requested.weak_skill ?? 0) < Math.ceil(p.budget * learningPolicy.weakShare) ? 0.73 : 0.38;
    } else if (context && (requested.context ?? 0) < Math.ceil(p.budget * learningPolicy.contextShare) && !isNew) priority += 0.12;
    if (p.mode === "checkpoint" && measured && measured.confidence >= 35 && q.input !== "choice") priority += 0.35;
    if (p.mode === "smart" && candidate.prerequisites?.some(concept => !p.known.has(concept)) &&
        valid.some(other => candidate.prerequisites?.includes(other.question.concept) && allowance > 0)) priority -= 0.35;
    priority -= Math.abs(q.difficulty - targetDifficulty) * 0.047;
    if (candidate.policy.format === "text") {
      if (p.preferences.answerPreference === "english" && candidate.policy.english?.length) priority += 0.06;
      if (p.preferences.answerPreference === "japanese" && (candidate.policy.evidence.japanese || candidate.policy.evidence.kana)) priority += 0.06;
    }
    if (p.preferences.inputPreference === "typed" && q.input === "text" || p.preferences.inputPreference === "choices" && q.input === "choice") priority += 0.07;
    priority -= p.seen.slice(-3).filter(row => row.skill === q.skill).length * 0.055;
    priority += candidate.source === "authored" && isNew ? 0.04 : 0;
    priority += tie(p.seed, candidateKey(candidate)) * 0.025;
    return [{ candidate, reason, corrective: false, priority }];
  });
  return pool.sort((a, b) => b.priority - a.priority)[0];
}
