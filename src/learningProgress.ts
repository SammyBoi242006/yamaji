import { createEmptyCard, fsrs, Rating, type Card, type Grade } from "ts-fsrs";
import { isCorrect, type Level, type Question, type Session } from "./study";
import type { FocusItem, LearningSubject } from "../supabase/functions/_shared/learning";

export const reviewRatings = [
  { label: "Again", value: Rating.Again },
  { label: "Hard", value: Rating.Hard },
  { label: "Good", value: Rating.Good },
  { label: "Easy", value: Rating.Easy },
] as const;

type SavedSchedule = Omit<Card, "due" | "last_review"> & { due: number; last_review?: number };
type ReviewEvent = { rating: Grade; at: number };
export type ReviewCard = { question: Question; schedule: SavedSchedule; reviews: ReviewEvent[] };
export type ReviewCards = Record<string, ReviewCard>;

const scheduler = fsrs({ request_retention: 0.9, enable_short_term: true, enable_fuzz: false });
const savedSchedule = ({ due, last_review, ...fields }: Card): SavedSchedule => ({
  ...fields, due: due.getTime(), last_review: last_review?.getTime(),
});

export const reviewKey = (question: Question) => question.itemKey && question.type ? `${question.type}:${question.itemKey}` : undefined;

export function addReviewCard(cards: ReviewCards, question: Question, now: number) {
  const key = reviewKey(question);
  if (!key || cards[key]) return cards;
  return { ...cards, [key]: { question, schedule: savedSchedule(createEmptyCard(now)), reviews: [] } };
}

export function reviewIntervals(card: ReviewCard, now: number) {
  return scheduler.repeat(card.schedule, now);
}

export function rateReviewCard(card: ReviewCard, rating: Grade, now: number): ReviewCard {
  const { card: next, log } = scheduler.next(card.schedule, now, rating);
  return { ...card, schedule: savedSchedule(next), reviews: [...card.reviews, { rating, at: log.review.getTime() }] };
}

export function formatInterval(milliseconds: number) {
  const minutes = Math.max(1, Math.round(milliseconds / 60_000));
  if (minutes < 60) return `${minutes} min`;
  if (minutes < 1440) return `${Math.round(minutes / 60)} hr`;
  const days = Math.round(minutes / 1440);
  return `${days} ${days === 1 ? "day" : "days"}`;
}

export type WeakItem = FocusItem & { term: string; subject: LearningSubject; level: Level; attempts: number; misses: number; lastMiss: number };

export function weakItems(history: Session[]): WeakItem[] {
  const items = new Map<string, WeakItem>();
  for (const session of history.slice(0, 30)) {
    for (const answer of session.answers) {
      const q = answer.question;
      const key = reviewKey(q);
      if (!key || !q.itemKey || !q.type || !q.subject || !answer.choice) continue;
      const item = items.get(key) ?? {
        itemKey: q.itemKey, type: q.type, term: q.term || q.prompt, subject: q.subject, level: q.level ?? session.level,
        attempts: 0, misses: 0, lastMiss: 0,
      };
      item.attempts++;
      if (!isCorrect(answer)) {
        item.misses++;
        item.lastMiss = Math.max(item.lastMiss, session.time);
      }
      items.set(key, item);
    }
  }
  return [...items.values()].filter(item => item.misses / item.attempts >= 0.3)
    .sort((a, b) => b.misses - a.misses || b.misses / b.attempts - a.misses / a.attempts || b.lastMiss - a.lastMiss);
}
