import type { LearningLevel } from "./learning.ts";
import type { AudioDialogue, JapaneseAudio, Skill, SmartAssignment, SmartFeedback } from "./smart.ts";

export type LessonKind = "writing" | "grammar" | "vocabulary" | "kanji" | "reading" | "listening" | "application";
export type JapaneseSegment = { text: string; reading?: string; note?: string; target?: boolean };
export type TeachingExample = { segments: JapaneseSegment[]; translation: string; audio?: string | JapaneseAudio };
export type QuestionPresentation =
  | { kind: "blank" | "correction" | "reading"; context?: JapaneseSegment[] }
  | { kind: "conversation"; speaker: string; context?: JapaneseSegment[] }
  | { kind: "matching"; cues: string[] };
export type LessonBlock =
  | { kind: "explanation" | "contrast" | "summary"; title: string; text: string }
  | { kind: "example" | "dialogue" | "passage" | "listening" | "speaking"; title: string; japanese: string; english: string; reading?: string;
    audio?: string | JapaneseAudio; speechText?: string; dialogue?: AudioDialogue; focus?: string }
  | { kind: "kana"; title: string; characters: { glyph: string; reading: string; note?: string; audio?: JapaneseAudio }[];
    focus: string; examples?: { glyph: string; word: string; meaning: string; audio?: JapaneseAudio }[] }
  | { kind: "vocabulary" | "kanji"; title: string; term: JapaneseSegment; meaning: string; audio?: string | JapaneseAudio; speechText?: string;
    example?: TeachingExample; note?: string }
  | { kind: "grammar"; title: string; explanation: string; pattern: string; example: TeachingExample; contrast?: TeachingExample }
  | { kind: "conjugation"; title: string; explanation: string; forms: { before: string; after: JapaneseSegment[]; label: string }[] }
  | { kind: "table"; title: string; headers: string[]; rows: string[][] };

export function optionalMediaKind(block: LessonBlock | undefined) {
  return block?.kind === "listening" || block?.kind === "speaking" ? block.kind : undefined;
}
export type Objective = { id: string; outcome: string; concept: string; skill: Skill; critical: boolean; requireApplication?: boolean };
export type LessonRoadmap = { id: string; title: string; outcome: string; minutes: number; kind: LessonKind; objectives: Objective[]; requires: string[]; group?: string };
export type ChapterRoadmap = { id: string; title: string; outcome: string; lessons: LessonRoadmap[]; challenge?: boolean; checkpointTitle?: string; practiceMinutes?: number };
export type CourseRoadmap = { id: string; version: number; level: LearningLevel; title: string; description: string; chapters: ChapterRoadmap[]; preview?: boolean; hasFinal?: boolean; finalTitle?: string };
export type CourseAvailability = { level: LearningLevel; title: string; available: boolean; courseId?: string };
export type CourseReference = { kind: "kanji" | "vocabulary" | "grammar"; ref: string; label: string; reading?: string };
export type Completion = "completed" | "skipped_by_assessment" | "needs_reinforcement";
export type CourseProgress = {
  enrolled: boolean; lessons: Record<string, Completion>; chapters: string[]; percent: number; due: number;
  active?: { id: string; target: string }; next?: string; finalPassed: boolean;
};
export type EvidenceSummary = { correct: number; total: number; passed: boolean; demonstrated: string[]; needsWork: string[]; accuracy: number;
  skills?: { skill: Skill; correct: number; total: number; independent: number }[] };
export type CourseRun = {
  id: string; target: string; title: string; version: number; block: number; blockCount: number;
  status: "active" | "complete"; kind: "lesson" | "checkpoint" | "challenge" | "final";
  expiresAt?: string;
  activity?: SmartAssignment; document?: LessonBlock; completed: number; budget: number;
  result?: EvidenceSummary; feedback?: SmartFeedback;
  lessonKind?: LessonKind;
  prefetchAudio?: JapaneseAudio;
  questionPresentation?: QuestionPresentation;
  practiceProgress?: { completed: number; total: number; reinforcement: boolean };
  objectiveNames?: Record<string, string>;
  review?: { prompt: string; feedback: SmartFeedback; answerText?: string }[];
};
