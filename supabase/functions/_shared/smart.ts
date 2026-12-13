import type { LearningLevel, LearningSubject } from "./learning.ts";
import type { EducationalEvaluation } from "./education.ts";
import type { LearnDuration, LearnPace } from "./learn.ts";

export const skillLabels = {
  recognition: "Meaning recognition", meaning: "Meaning recall", onReading: "On’yomi recall", kunReading: "Kun’yomi recall",
  reading: "Kana and reading recall", production: "Japanese production", spelling: "Kanji spelling",
  contextual: "Contextual understanding", particle: "Particle usage", conjugation: "Conjugation",
  formation: "Grammar formation", construction: "Sentence construction", discrimination: "Discrimination",
  comprehension: "Passage comprehension", association: "Vocabulary association",
  auditoryRecognition: "Auditory recognition", listeningComprehension: "Listening comprehension", dictation: "Japanese dictation",
} as const;
export type Skill = keyof typeof skillLabels;
export type PlaybackRate = 0.5 | 0.75 | 1;
export type KanaInputMode = "native" | "romaji-hiragana" | "romaji-katakana" | "kana-keys";
type ReviewedAudio = { id: string; version: number; reviewed: true; license: string; duration?: number; speaker?: string;
  bytes?: number; md5?: string; provenance?: string; language?: "ja-JP" };
export type JapaneseAudio =
  | { source: "device"; script: string; language?: "ja-JP" }
  | (ReviewedAudio & { source: "recorded" | "generated"; uri: string; offline?: boolean })
  | (ReviewedAudio & { source: "bundled"; asset: string });
export type DialogueLine = { id: string; speakerId: string; speaker: string; audio: JapaneseAudio };
export type AudioDialogue = { id: string; version: number; title?: string; lines: DialogueLine[]; allowLinePlayback?: boolean };
export type AudioExercise = {
  kind: "audio-recognition" | "word-recognition" | "audio-meaning" | "sound-discrimination" | "listening" | "dialogue-listening" |
    "practical-listening" | "appropriate-response" | "dictation";
  audio: JapaneseAudio;
  optional?: boolean;
  dialogue?: AudioDialogue;
  rates?: PlaybackRate[];
  maxPlays?: number;
  dictationLevel?: 1 | 2 | 3 | 4 | 5 | 6;
};
export type SmartMode = "smart" | "diagnostic" | "topic" | "checkpoint";
export type SmartPreferences = {
  level: LearningLevel;
  dailyMinutes: number;
  sessionMinutes: number;
  newLimit: number;
  subjects: LearningSubject[];
  answerPreference: "flexible" | "japanese" | "english";
  inputPreference: "balanced" | "typed" | "choices";
  showHints: boolean;
  showReadings: boolean;
  largerText: boolean;
  prioritizeReviews: boolean;
  learnPace?: LearnPace;
  learnMinutes?: LearnDuration;
};
export type SmartQuestion = {
  template: string;
  version: number;
  concept: string;
  skill: Skill;
  level: LearningLevel;
  subject: LearningSubject;
  difficulty: 1 | 2 | 3 | 4 | 5;
  title: string;
  prompt: string;
  context?: string;
  support?: string;
  input: "choice" | "text" | "order";
  instruction: string;
  audioExercise?: AudioExercise;
  responseStyle?: "japanese-sentence";
  assistedKana?: "hiragana" | "katakana" | "either";
  kanaKeys?: string[];
  previewAudio?: boolean;
  options?: { id: string; text: string }[];
};
export type SmartAnswer = string | string[];
export type Status = "correct" | "partially_correct" | "incorrect" | "uncertain" | "skipped" | "invalid_question";
export type RatingName = "Again" | "Hard" | "Good" | "Easy";
export type SmartFeedback = {
  status: Status;
  score: number | null;
  match: string;
  original: SmartAnswer | null;
  normalized: string;
  language: "japanese" | "latin" | "mixed" | "none";
  expected: string;
  reading?: string;
  accepted?: string;
  confidence: number;
  semantic: boolean | null;
  grammatical: boolean | null;
  errors: string[];
  demonstrated: Skill[];
  reinforce: Skill[];
  notAssessed: Skill[];
  explanation: string;
  audio?: { transcript: string; meaning: string; assisted: boolean; playbackRate?: PlaybackRate; playbackCount?: number;
    lines?: { id: string; speaker: string; transcript: string; translation: string }[] };
  inputMode?: KanaInputMode;
  correction?: string;
  item?: { concept: string; skill: Skill; due: string; automatic: RatingName; final: RatingName };
  evaluator: number;
  questionVersion: number;
  educational?: EducationalEvaluation;
};
export type SmartAssignment = {
  id: string; question: Omit<SmartQuestion, "template" | "concept" | "title">; hints: string[]; hintAvailable: boolean; reason: string; corrective: boolean; feedback?: SmartFeedback;
  hintSound?: JapaneseAudio;
};
export type SmartSummary = {
  attempted: number; correct: number; partial: number; skipped: number; ungraded: number; newItems: number;
  assisted: { correct: number; count: number }; independent: { correct: number; count: number };
  reviewed: number; due: number; skills: Skill[]; recommendation: string;
};
export type SmartSession = { id: string; mode: SmartMode; status: "active" | "complete"; budget: number; completed: number; activity?: SmartAssignment; summary?: SmartSummary };
export type MasteryView = { concept: string; title: string; skill: Skill; mastery: number; confidence: number; attempts: number; state: string; due?: string };
export type SmartDashboard = {
  preferences: SmartPreferences; due: number; today: number; active?: string;
  weak: MasteryView[]; mastered: number; recommendation: string; reason: string;
};
