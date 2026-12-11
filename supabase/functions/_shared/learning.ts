export type LearningLevel = "N5" | "N4" | "N3" | "N2" | "N1";
export const learningSubjects = ["Kanji", "Vocabulary", "Grammar", "Radicals", "Reading"] as const;
export type LearningSubject = (typeof learningSubjects)[number];
export const exerciseLabels = {
  kanjiMeaning: "Kanji meaning",
  kanjiReading: "Kanji reading",
  vocabulary: "Vocabulary recognition",
  reverseVocabulary: "Reverse vocabulary",
  fillBlank: "Fill in the blank",
  sentenceOrder: "Sentence ordering",
  grammar: "Grammar recognition",
  reading: "Contextual reading",
  radical: "Primary radical",
} as const;
export type ExerciseType = keyof typeof exerciseLabels;
export const mockSections = ["Kanji and vocabulary", "Grammar", "Reading"] as const;
export const mockSubjects = ["Kanji", "Vocabulary", "Grammar", "Reading"] as const;
export type MockSection = (typeof mockSections)[number];
export const mockMinutes = 15;
export const mockQuestionCount = 20;
export type LearningMode = "practice" | "focus" | "mock";
export type FocusItem = { itemKey: string; type: ExerciseType };
export type LearningRequest = {
  mode: LearningMode;
  subjects: readonly LearningSubject[];
  levels: readonly LearningLevel[];
  count: number;
  focus?: readonly FocusItem[];
};
type Option = { id: string; text: string };
export type LearningQuestion = FocusItem & {
  id: string;
  subject: LearningSubject;
  level: LearningLevel;
  term: string;
  prompt: string;
  passage?: string;
  section?: MockSection;
} & (
  | { format: "choice" | "order"; options: Option[] }
  | { format: "kana" }
);
export type LearningDeck = { questions: LearningQuestion[]; ticket: string };
export type LearningAnswer = string | string[] | null;
export type GradedAnswer = { correct: boolean; choice: string; answer: string; explanation: string };
