import type { AssessmentIntent, MistakeCategory } from "../../../_shared/education.ts";
import type { Skill, SmartFeedback } from "../../../_shared/smart.ts";
import type { SmartCandidate } from "./evaluation.ts";

export const evidenceWindow = { recent: 8, delayedMs: 86_400_000, repeated: 2, strongAttempts: 3, strongFamilies: 2 } as const;
export type EvidenceMode = "recognition" | "independent" | "assisted";
export type LearnObservation = {
  id: string; session: string; question: string; family: string; version: number; time: number;
  concept: string; skill: Skill; dimension: AssessmentIntent; mode: EvidenceMode; correct: boolean;
  revealed?: boolean;
  mistake?: MistakeCategory; confusedWith?: string;
};
export type KnowledgeState = "not_introduced" | "introduced" | "insufficient_evidence" | "developing" | "demonstrated" | "strong" | "needs_reinforcement";
export type DiagnosisState = "unresolved" | "possible" | "repeated_pattern" | "strongly_supported" | "improving" | "resolved";
export type Diagnosis = {
  concept: string; dimension: AssessmentIntent; category?: MistakeCategory; confusedWith?: string;
  state: DiagnosisState; mistakes: string[]; contrasts: string[]; first: number; last: number;
};

// This fallback maps only unambiguous legacy Smart Practice dimensions for cross-feature use.
export function dimensionFor(candidate: SmartCandidate, skill = candidate.question.skill): AssessmentIntent | undefined {
  if (skill !== candidate.question.skill) return skill === "meaning" || skill === "contextual" ? "semantic_recall" : undefined;
  if (candidate.education) return candidate.education.intent;
  const { input, concept, subject } = candidate.question;
  switch (skill) {
    case "recognition":
      return input === "choice" ? concept.startsWith("course:kana:") ? "visual_recognition" :
        subject === "Grammar" ? "grammar_recognition" : "semantic_recognition" : undefined;
    case "meaning": return input === "text" ? "semantic_recall" : input === "choice" ? "semantic_recognition" : undefined;
    case "reading":
      if (input !== "text") return;
      if (subject === "Kanji") return "kanji_reading";
      return concept.startsWith("course:kana:") && candidate.policy.format === "text" &&
        /^[\p{Script=Hiragana}\p{Script=Katakana}]+$/u.test(candidate.policy.answer) ? "kana_recall" : undefined;
    case "onReading": case "kunReading": return input === "text" ? "kanji_reading" : undefined;
    case "spelling": return "kanji_production";
    case "production": return "vocabulary_production";
    case "particle": case "conjugation": case "formation": return input === "text" ? "grammar_production" : undefined;
    case "construction": return input === "order" ? "sentence_ordering" : input === "text" ? "sentence_production" : undefined;
    case "comprehension": return "reading_comprehension";
    case "auditoryRecognition": return "auditory_recognition";
    case "listeningComprehension": return "listening_comprehension";
    case "dictation": return "dictation";
  }
}

type Source = {
  assignment_id: string; session_id: string; snapshot: SmartCandidate; evaluation: SmartFeedback; submitted_at: string;
  assistance: number; confusion?: string | null; corrective?: boolean;
};
export function observe(row: Source): LearnObservation | undefined {
  const { snapshot, evaluation: f } = row;
  const q = snapshot.question, e = f.educational;
  const time = Date.parse(row.submitted_at);
  if (!Number.isFinite(time) || f.questionVersion !== q.version || q.previewAudio ||
      (q.audioExercise?.audio.source === "device") || !["correct", "incorrect", "partially_correct"].includes(f.status)) return;
  const correct = f.status === "correct";
  const assisted = row.corrective || row.assistance > 0 || f.audio?.assisted || e?.evidenceEligibility === "assisted" ||
    !!f.inputMode && f.inputMode !== "native" || f.match === "romaji";
  // Corrections and supported answers may inform assistance needs. They cannot constitute a diagnosis.
  if (assisted && !correct && !e?.answerRevealed || f.status === "partially_correct") return;
  const skill = correct && !assisted ? f.demonstrated[0] : f.reinforce[0] ?? q.skill;
  if (!skill || correct && !assisted && e?.evidenceEligibility === "none") return;
  const dimension = dimensionFor(snapshot, skill);
  if (!dimension) return;
  // A matching/sequence result only supplies one scoped observation when it has one target.
  if ((e?.concepts.length ?? 1) > 1) return;
  const mode = assisted ? "assisted" : q.input === "text" ? "independent" : "recognition";
  const mistake = correct || assisted ? undefined : e?.possibleMistakes[0]?.category;
  const confusedWith = mistake ? e?.confusedWith ?? row.confusion ?? undefined : undefined;
  return { id: row.assignment_id, session: row.session_id, question: q.template, family: e?.familyId ?? q.template, version: q.version,
    time, concept: q.concept, skill, dimension, mode, correct, mistake, confusedWith, revealed: e?.answerRevealed };
}

export function evidenceKey(concept: string, dimension: AssessmentIntent) {
  return concept + "|" + dimension;
}

export function uniqueObservations(records: readonly LearnObservation[]) {
  return [...new Map(records.map(row => [row.id, row])).values()].sort((a, b) => a.time - b.time || a.id.localeCompare(b.id));
}

export function knowledge(records: readonly LearnObservation[], introduced: boolean) {
  const history = uniqueObservations(records);
  const eligible = history.filter(item => item.mode !== "assisted").slice(-evidenceWindow.recent);
  const successful = eligible.filter(item => item.correct);
  const failures = eligible.length - successful.length;
  const distinct = new Set(successful.map(item => item.question)).size;
  const families = new Set(successful.map(item => item.family)).size;
  const first = history.find(item => item.correct && item.mode !== "assisted");
  const delayed = first ? successful.filter(item => item.session !== first.session && item.time - first.time >= evidenceWindow.delayedMs).length : 0;
  const state: KnowledgeState = !history.length ? introduced ? "introduced" : "not_introduced"
    : !eligible.length ? "insufficient_evidence"
    : failures >= 2 && eligible.slice(-3).filter(item => !item.correct).length >= 2 ? "needs_reinforcement"
    : distinct >= evidenceWindow.strongAttempts && families >= evidenceWindow.strongFamilies && delayed > 0 && successful.length >= eligible.length * 0.8 ? "strong"
    : distinct >= 2 && successful.length >= eligible.length * 0.7 ? "demonstrated"
    : eligible.length >= 2 ? "developing" : "insufficient_evidence";
  return { state, failures, families, distinct, delayed, successful: successful.length,
    assisted: history.filter(item => item.mode === "assisted" && item.correct).length };
}

export function diagnose(records: readonly LearnObservation[]): Diagnosis[] {
  const outcomes = uniqueObservations(records).filter(record => record.mode !== "assisted");
  const misses = new Map<string, LearnObservation[]>();
  for (const row of outcomes) if (!row.correct) {
    const key = [row.concept, row.dimension, row.mistake, row.confusedWith].join("|");
    const matches = misses.get(key) ?? [];
    matches.push(row);
    misses.set(key, matches);
  }
  return [...misses.values()].map(group => {
    const first = group[0], last = group.at(-1)!;
    const distinct = new Set(group.map(row => row.question)).size;
    const sessions = new Set(group.map(row => row.session)).size;
    const improved = outcomes.filter(row => row.correct && row.concept === first.concept && row.dimension === first.dimension && row.time > last.time);
    const contrasting = new Set(improved.map(row => row.question)).size;
    const delayed = improved.some(row => row.session !== last.session && row.time - last.time >= evidenceWindow.delayedMs);
    const state: DiagnosisState = !first.mistake ? "unresolved"
      : contrasting >= 2 && delayed ? "resolved" : improved.length ? "improving"
      : distinct >= 3 && sessions >= 2 ? "strongly_supported"
      : distinct >= evidenceWindow.repeated ? "repeated_pattern" : "possible";
    return { concept: first.concept, dimension: first.dimension, category: first.mistake, confusedWith: first.confusedWith,
      state, mistakes: group.map(row => row.id), contrasts: improved.map(row => row.id), first: first.time, last: last.time };
  });
}

export function preferredDifficulty(records: readonly LearnObservation[], baseline: number) {
  const observations = uniqueObservations(records).filter(row => row.mode !== "assisted").slice(-evidenceWindow.recent);
  if (new Set(observations.map(row => row.question)).size < 3) return baseline;
  const success = observations.filter(row => row.correct).length / observations.length;
  return success >= 0.8 ? Math.min(5, baseline + 1) : success < 0.5 ? Math.max(1, baseline - 1) : baseline;
}
