import type { LearningLevel } from "./learning.ts";
import type { LearnPace, LearnRecommendation, LearnSummary } from "./learn.ts";
import type { AudioDialogue, JapaneseAudio, Skill, SmartAssignment, SmartFeedback } from "./smart.ts";

export type LessonKind = "writing" | "grammar" | "vocabulary" | "kanji" | "reading" | "listening" | "application";
export type JapaneseSegment = { text: string; reading?: string; note?: string; target?: boolean };
export type TeachingExample = { segments: JapaneseSegment[]; translation: string; audio?: string | JapaneseAudio };
export type ContextIllustration = "flower" | "mountain" | "peach" | "ear" | "river" | "coat";
export type QuestionPresentation =
  | { kind: "blank" | "correction" | "reading"; context?: JapaneseSegment[] }
  | { kind: "conversation"; speaker: string; context?: JapaneseSegment[] }
  | { kind: "matching"; cues: string[] }
  | { kind: "illustration"; scene: ContextIllustration };
export type LessonBlock =
  | { kind: "explanation" | "contrast" | "summary"; title: string; text: string }
  | { kind: "example" | "dialogue" | "passage" | "listening" | "speaking"; title: string; japanese: string; english: string; reading?: string;
    audio?: string | JapaneseAudio; speechText?: string; dialogue?: AudioDialogue; focus?: string }
  | { kind: "kana"; title: string; characters: { glyph: string; reading: string; note?: string; audio?: JapaneseAudio }[];
    focus: string; showReading?: boolean; examples?: { glyph: string; word: string; meaning: string; audio?: JapaneseAudio }[] }
  | { kind: "sound-comparison"; title: string; focus: string; cards: { text: string; reading: string; audio: JapaneseAudio }[] }
  | { kind: "word-scene"; title: string; text: string; referenceOnly?: boolean; places: { label: string; meaning: string }[] }
  | { kind: "vocabulary" | "kanji"; title: string; term: JapaneseSegment; meaning: string; audio?: string | JapaneseAudio; speechText?: string;
    example?: TeachingExample; note?: string; breakdown?: { text: string; reading: string; audio: JapaneseAudio }[] }
  | { kind: "grammar"; title: string; explanation: string; pattern: string; example: TeachingExample; contrast?: TeachingExample }
  | { kind: "conjugation"; title: string; explanation: string; forms: { before: string; after: JapaneseSegment[]; label: string }[] }
  | { kind: "table"; title: string; headers: string[]; rows: string[][] };

export function optionalMediaKind(block: LessonBlock | undefined) {
  return block?.kind === "listening" || block?.kind === "speaking" ? block.kind : undefined;
}
export type Objective = { id: string; outcome: string; concept: string; skill: Skill; critical: boolean; requireApplication?: boolean; assessmentPart?: string };
export type LessonRoadmap = { id: string; title: string; outcome: string; minutes: number; kind: LessonKind; objectives: Objective[]; requires: string[]; group?: string };
export type ChapterRoadmap = { id: string; title: string; outcome: string; lessons: LessonRoadmap[]; challenge?: boolean; checkpointTitle?: string; practiceMinutes?: number;
  checkpointMinutes?: number; placement?: boolean };
export type CourseRoadmap = { id: string; version: number; level: LearningLevel; title: string; description: string; chapters: ChapterRoadmap[]; preview?: boolean;
  playablePreview?: boolean; earlyAccess?: boolean; hasFinal?: boolean; finalTitle?: string };
export type CourseAvailability = { level: LearningLevel; title: string; available: boolean; courseId?: string };
export type CourseReference = { kind: "kanji" | "vocabulary" | "grammar"; ref: string; label: string; reading?: string };
export type Completion = "completed" | "skipped_by_assessment" | "needs_reinforcement";
export type CourseProgress = {
  enrolled: boolean; lessons: Record<string, Completion>; chapters: string[]; percent: number; due: number; previewMilestones?: string[];
  active?: { id: string; target: string }; next?: string; finalPassed: boolean;
  recommendation?: LearnRecommendation;
};
export type EvidenceSummary = { correct: number; total: number; passed: boolean; demonstrated: string[]; needsWork: string[]; accuracy: number;
  unverified?: string[];
  sections?: { title: string; demonstrated: number; total: number; unverified: number }[];
  learning?: LearnSummary;
  skills?: { skill: Skill; correct: number; total: number; independent: number }[] };
export type CourseRun = {
  id: string; target: string; title: string; version: number; block: number; blockCount: number;
  status: "active" | "complete"; kind: "lesson" | "checkpoint" | "challenge" | "final";
  expiresAt?: string;
  finishedAt?: string;
  preview?: boolean;
  earlyAccess?: boolean;
  plan?: { pace: LearnPace; minutes: number };
  assessmentPart?: string;
  recommendation?: LearnRecommendation;
  contrast?: LessonBlock;
  activity?: SmartAssignment; document?: LessonBlock; completed: number; budget: number;
  result?: EvidenceSummary; feedback?: SmartFeedback;
  lessonKind?: LessonKind;
  prefetchAudio?: JapaneseAudio;
  questionPresentation?: QuestionPresentation;
  practiceProgress?: { completed: number; total: number; reinforcement: boolean };
  objectiveNames?: Record<string, string>;
  optionalPractice?: LessonBlock[];
  review?: { prompt: string; feedback: SmartFeedback; answerText?: string }[];
};
