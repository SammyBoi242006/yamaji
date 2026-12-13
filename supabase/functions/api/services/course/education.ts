import type { AssessmentIntent, MistakeCategory } from "../../../_shared/education.ts";
import type { AudioExercise, Skill } from "../../../_shared/smart.ts";
import type { LessonBlock } from "../../../_shared/course.ts";

export type CurriculumLink = { course: string; version: number; level: "N5"; section: string; unit: string; node: string };
export type LearningObjective = {
  id: string;
  curriculum: CurriculumLink;
  concepts: string[];
  prerequisites: string[];
  outcome: string;
  skill: Skill;
  requiredEvidence: AssessmentIntent[];
  assessmentPolicy: "independent" | "contextual" | "recognition";
  remediation: string[];
};

export type ReviewMethod = "human_linguistic" | "human_pedagogical" | "human_audio" | "ai_assisted";
export const rubric = { linguistic: 20, answers: 20, clarity: 15, alignment: 15, distractors: 10, prerequisites: 10, explanation: 10 } as const;
export type Review = {
  reviewer: string;
  method: ReviewMethod;
  reviewedOn: string;
  decision: "pass" | "revise";
  scores?: Partial<Record<keyof typeof rubric, number>>;
  notes?: string;
};
export type Publication = {
  state: "draft" | "validation_failed" | "structurally_validated" | "review_required" | "reviewed" | "approved" | "published" | "deprecated";
  provenance: string;
  license: string;
  reviews: Review[];
  limitations: string[];
  waivers?: { code: "duplicate_prompt" | "near_duplicate" | "repeated_worked_example"; reason: string }[];
  blockers?: ("incorrect_japanese" | "incorrect_key" | "ambiguous_key" | "misleading_feedback" | "licensing")[];
  decision?: { by: string; on: string };
  correction?: { replaces: number; reason: string; fields: string[] };
};

export type InstructionalActivity = {
  id: string;
  version: number;
  objective: string;
  introduces: string[];
  prerequisites: string[];
  blocks: LessonBlock[];
  followUp: string[];
  publication: Publication;
};

export type Script = "hiragana" | "katakana" | "kanji" | "japanese" | "latin" | "digits";
export type AnswerForm = { text: string; language: "ja" | "en" | "number"; script: Script };
export type Distractor = {
  id: string;
  text: string;
  category: "semantic" | "visual" | "phonological" | "grammatical" | "morphological" | "contextual";
  mistake: MistakeCategory;
  explanation: string;
  concept?: string;
};
export type KnownResponse = {
  text: string;
  verdict: "incorrect" | "partial";
  mistake?: MistakeCategory;
  concept?: string;
  semantic?: boolean;
  missing?: Skill[];
  explanation: string;
};

type Identity = { id: string; version: number; family: string; objective: string; concepts: string[]; intent: AssessmentIntent };
export type EducationScope = Identity & { legacy: true };
export type Assessment = Identity & {
  publication: Publication;
  prerequisites: string[];
  secondarySkills: Skill[];
  cognitiveDemand: 1 | 2 | 3 | 4 | 5;
  feedback: { explanation: string; contrast?: string; remediation: string[] };
  hints: { text: string; revealsAnswer: boolean }[];
  hintSound?: string;
} & (
  | { mode: "choice"; distractors: Distractor[]; correct: string; options: { id: string; text: string }[] }
  | { mode: "matching" | "ordering"; slots?: string[]; tiles: string[]; sequence: string[]; alternatives?: string[][] }
  | { mode: "text"; answer: AnswerForm; alternatives: AnswerForm[]; languages: AnswerForm["language"][]; scripts: Script[];
      normalization: "strict" | "sentence" | "gloss" | "latin_reading"; fallback: "uncertain" | "closed"; known: KnownResponse[];
      constraints: { register?: "polite" | "plain"; tense?: "past" | "nonpast"; polarity?: "affirmative" | "negative";
        construction?: string; meaning?: string };
    }
);

export type AssessmentMedia = { required: true; kind: AudioExercise["kind"]; transcript: string; meaning: string; assetId?: string;
  exercise?: AudioExercise; lines?: { id: string; speaker: string; transcript: string; translation: string; assetId?: string }[] };
export type AssessmentItem = Assessment & { instruction: string; prompt: string; context?: string; media?: AssessmentMedia };

export const semanticIntents: ReadonlySet<AssessmentIntent> = new Set([
  "semantic_recognition", "semantic_recall", "reading_comprehension", "listening_comprehension",
]);
export const productionIntents: ReadonlySet<AssessmentIntent> = new Set([
  "kana_recall", "kanji_reading", "kanji_production", "vocabulary_production", "grammar_production", "sentence_production", "dictation", "practical_response",
]);

export function normalizeEducational(text: string, policy: "strict" | "sentence" | "gloss" | "latin_reading") {
  // Width folding is limited to ASCII and half-width kana. NFKC would also fold unrelated compatibility characters.
  const value = text.replace(/[\uFF01-\uFF5E\uFF61-\uFF9F]+/gu, width => width.normalize("NFKC")).normalize("NFC").trim();
  if (policy === "sentence") return value.replace(/。$/u, "").trim();
  if (policy === "gloss") return value.replace(/[.!]$/u, "").replace(/\s+/gu, " ").trim().toLowerCase();
  if (policy === "latin_reading") return value.toLowerCase();
  return value;
}

export function fitsScript(value: string, script: Script) {
  const clean = value.replace(/[\s、。，．,・。！？!?「」『』]/gu, "");
  if (script === "latin") return /\p{Script=Latin}/u.test(clean) && !/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u.test(clean);
  if (script === "digits") return /^\d+$/u.test(clean);
  if (script === "hiragana") return /^[\p{Script=Hiragana}ー]+$/u.test(clean);
  if (script === "katakana") return /^[\p{Script=Katakana}ー]+$/u.test(clean);
  const japanese = /^[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}々ー\d]+$/u.test(clean) && !/^\d+$/u.test(clean);
  return japanese && (script !== "kanji" || /\p{Script=Han}/u.test(clean));
}
