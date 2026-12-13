export const learnPaces = ["comfortable", "balanced", "intensive"] as const;
export const learnDurations = [5, 10, 15, 20, 30] as const;
export type LearnPace = typeof learnPaces[number];
export type LearnDuration = typeof learnDurations[number];
export type LearnReason =
  | "resume" | "instruction" | "curriculum" | "reassessment" | "due_review" | "reinforcement"
  | "repeated_pattern" | "modality_gap" | "advance_difficulty" | "bank_exhausted";
export type LearnRecommendation = { reason: LearnReason; message: string };
export type LearnSummary = {
  independent: number;
  recognition: number;
  assisted: number;
  delayed: number;
  additional: number;
  reviewed: number;
  focus?: LearnRecommendation;
};
