import { createEmptyCard, fsrs, Rating, type CardInput, type Grade } from "npm:ts-fsrs@5.4.2";
import type { RatingName, Skill } from "../../../_shared/smart.ts";
import { type Evaluation, type SmartCandidate } from "./evaluation.ts";
import { learningPolicy } from "./policy.ts";

export type StoredReview = { schedule: CardInput; revision: number; due_at: string; retention: number };
const ratings = { Again: Rating.Again, Hard: Rating.Hard, Good: Rating.Good, Easy: Rating.Easy } as const;
const eligible = new Set<Skill>(["reading", "onReading", "kunReading", "meaning", "particle", "conjugation", "production", "spelling", "formation", "contextual", "dictation", "listeningComprehension", "auditoryRecognition"]);

export function reviewTarget(candidate: SmartCandidate, evaluation: Evaluation, hint: number, corrective: boolean, reveal: boolean): Skill | undefined {
  if (candidate.previewPractice || corrective || candidate.question.input !== "text" || candidate.audioNote && hint > 0) return;
  const { status, match } = evaluation.feedback;
  if (reveal && eligible.has(candidate.question.skill)) return candidate.question.skill;
  if (status !== "correct" && !(status === "incorrect" && hint === 0)) return;
  if ((match === "contextual_equivalent" && candidate.question.skill !== "meaning" && !candidate.audioNote) || hint >= 2) return;
  const skill = evaluation.evidence[0]?.skill;
  return skill === candidate.question.skill && eligible.has(skill) ? skill : undefined;
}

export function scheduleReview(skill: Skill, previous: StoredReview | null, evaluation: Evaluation, hint: number, now: number,
  override?: { rating: RatingName; reason: string }) {
  if (previous && Date.parse(previous.due_at) > now) return null;
  const retention = previous?.retention ?? learningPolicy.recallTarget;
  const scheduler = fsrs({ request_retention: retention, enable_short_term: true, enable_fuzz: false });
  const input = previous?.schedule ?? createEmptyCard<CardInput>(now);
  const easy = !!previous && previous.schedule.reps >= 4 && previous.schedule.lapses === 0 && previous.schedule.stability >= 7;
  const automatic: RatingName = evaluation.feedback.status !== "correct" ? "Again" : hint ? "Hard" : easy ? "Easy" : "Good";
  const permitted = automatic === "Again" ? ["Again"] : hint ? ["Again", "Hard"] : ["Again", "Hard", "Good", "Easy"];
  const final = override && permitted.includes(override.rating) ? override.rating : automatic;
  const { card } = scheduler.next(input, now, ratings[final] as Grade);
  return { skill, revision: previous?.revision ?? 0, retention, schedule: card, due: card.due.toISOString(), automatic, final,
    overrideReason: final !== automatic ? override?.reason : undefined };
}
