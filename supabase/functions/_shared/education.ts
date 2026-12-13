import type { KanaInputMode, Skill } from "./smart.ts";

export type AssessmentIntent =
  | "visual_recognition" | "semantic_recognition" | "semantic_recall" | "kana_recall"
  | "kanji_reading" | "kanji_production" | "vocabulary_production" | "grammar_recognition" | "grammar_production"
  | "sentence_production" | "sentence_ordering" | "kana_ordering" | "reading_decoding" | "reading_comprehension" | "auditory_recognition"
  | "listening_comprehension" | "dictation" | "practical_response";

export const mistakeCategories = [
  "visual_confusion", "voicing", "handakuten", "small_kana", "gemination", "vowel_length",
  "meaning_confusion", "reading_confusion", "lexical_substitution", "direct_object", "destination",
  "action_location", "tense", "polarity", "conjugation", "adjective_class", "register",
  "missing_component", "orthography", "time_extraction", "number_extraction", "information_extraction",
  "sound_discrimination", "dialogue_extraction", "incomplete_expression", "sequence_difference", "ambiguity",
] as const;
export type MistakeCategory = typeof mistakeCategories[number];

export type EducationalEvaluation = {
  questionId: string;
  familyId: string;
  contentVersion: number;
  policyVersion: number;
  objectiveId: string;
  concepts: string[];
  intent: AssessmentIntent;
  attemptId?: string;
  verdict: "correct" | "partially_demonstrated" | "incorrect" | "uncertain" | "unavailable";
  semanticCorrectness: "correct" | "incorrect" | "unknown" | "not_applicable";
  objectiveDemonstrated: boolean;
  missingSkills: Skill[];
  possibleMistakes: { category: MistakeCategory; supportingEvidence: string }[];
  method: string;
  alternative?: string;
  hintsUsed: number;
  answerRevealed?: boolean;
  inputMode?: KanaInputMode;
  evidenceEligibility: "independent" | "recognition" | "assisted" | "none";
  preview?: true;
  environment?: "preview" | "production";
  confusedWith?: string;
  pairs?: { cue: string; response: string; correct: boolean }[];
};
