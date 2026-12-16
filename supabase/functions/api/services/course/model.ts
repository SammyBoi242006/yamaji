import type { ChapterRoadmap, CourseRoadmap, LessonBlock, LessonRoadmap, Objective, QuestionPresentation } from "../../../_shared/course.ts";
import type { LearningLevel, LearningSubject } from "../../../_shared/learning.ts";
import type { Skill } from "../../../_shared/smart.ts";
import type { SmartCandidate, TextPolicy } from "../smart/evaluation.ts";
import { assessmentAudioAllowed } from "./audioPolicy.ts";
import type { EducationalContent, Withdrawal } from "./courseEducation.ts";

export type CourseQuestion = SmartCandidate & { objective: string; role: "recall" | "apply" | "repair" | "assessment"; presentation?: QuestionPresentation;
  beforeTeaching?: boolean; reserve?: boolean; courseReview?: boolean; assessmentPart?: string };
export type Lesson = LessonRoadmap & { blocks: LessonBlock[]; questions: CourseQuestion[]; assessment: CourseQuestion[]; references: string[] };
export type Chapter = Omit<ChapterRoadmap, "lessons"> & { lessons: Lesson[]; assessmentLessons?: string[]; practiceAudio?: CourseQuestion[]; milestone?: Lesson };
export type Course = Omit<CourseRoadmap, "chapters"> & { chapters: Chapter[]; final: CourseQuestion[]; completeEdition: boolean;
  requireCurrentFinal?: boolean; educationalContent?: EducationalContent; withdrawals?: readonly Withdrawal[] };

type Key = { objective: Objective; level: LearningLevel; subject: LearningSubject };
export type Drill = (key: Key, role: CourseQuestion["role"], index: number) => CourseQuestion;

function base({ objective, level, subject }: Key, role: CourseQuestion["role"], index: number, prompt: string) {
  return { concept: objective.concept, subject, level, skill: objective.skill, title: objective.outcome, prompt,
    template: `course:${objective.id}:${role}:${index}`, version: 1,
    difficulty: role === "repair" ? 1 as const : role === "recall" ? 2 as const : 3 as const };
}

export function select(prompt: string, answer: string, other: string[], explanation: string, context?: string): Drill {
  return (key, role, index) => {
    const options = [...other];
    const correct = [...prompt].reduce((sum, char) => sum + char.codePointAt(0)!, index) % (options.length + 1);
    options.splice(correct, 0, answer);
    const skill = key.objective.skill === "comprehension" || key.objective.skill === "contextual" || key.objective.skill === "discrimination" ? key.objective.skill : "recognition";
    return { objective: key.objective.id, role, source: "authored", hints: [],
      question: { ...base(key, role, index, prompt), skill, input: "choice", context, instruction: "Choose one answer.", options: options.map((text, id) => ({ id: String(id), text })) },
      policy: { format: "choice", options, correct: String(correct), explanation } };
  };
}

export function write(prompt: string, answer: string, explanation: string, options: {
  variants?: string[]; kana?: string[]; english?: string[]; reading?: string; instruction?: string;
  wrong?: TextPolicy["incorrect"]; context?: string; hints?: string[]; acceptLatin?: boolean; semanticSkill?: Skill;
  assistedKana?: "hiragana" | "katakana" | "either"; meaningOnly?: string[];
} = {}): Drill {
  return (key, role, index) => {
    const skill = key.objective.skill;
    return { objective: key.objective.id, role, source: "authored", hints: options.hints ?? [],
      question: { ...base(key, role, index, prompt), input: "text", context: options.context, assistedKana: options.assistedKana, instruction: options.instruction ??
        (options.english ? "Give the Japanese expression or its matching English meaning." : options.kana ? "Use Japanese kana or kanji where appropriate." : "Use the Japanese form requested.") },
      policy: { format: "text", answer, kana: options.kana, japanese: options.variants, english: options.english, reading: options.reading, meaningOnly: options.meaningOnly,
        allowRomaji: options.acceptLatin ?? false, incorrect: options.wrong, evidence: { japanese: skill, kana: options.kana ? skill : undefined, semantic: options.english ? options.semanticSkill ?? "contextual" : undefined }, explanation } };
  };
}

export const explain = (title: string, text: string): LessonBlock => ({ kind: "explanation", title, text });
export const contrast = (title: string, text: string): LessonBlock => ({ kind: "contrast", title, text });
export const example = (japanese: string, english: string, reading?: string, title = "In context"): LessonBlock => ({ kind: "example", title, japanese, english, reading, audio: japanese });
export const passage = (title: string, japanese: string, english: string, reading?: string): LessonBlock => ({ kind: "passage", title, japanese, english, reading, audio: japanese });

type Draft = {
  id: string; title: string; outcome: string; kind: LessonRoadmap["kind"]; skill: Skill; subject: LearningSubject; concept: string;
  minutes?: number; requires?: string[]; references?: string[]; blocks: LessonBlock[];
  recall: Drill; apply: Drill; repair: Drill; check: Drill; alternate: Drill;
  group?: string; practice?: Drill[]; requireApplication?: boolean;
};
const hints: Partial<Record<Skill, string>> = {
  reading: "Read one beat at a time. Check for small kana, voicing marks and vowel length.",
  particle: "Identify the grammatical role of the word right before the blank.",
  formation: "Identify the words around the blank before choosing the form that connects them.",
  conjugation: "Check the requested tense, polarity and politeness, then identify the stem.",
  construction: "Find the action and who or what it affects before assembling the whole expression.",
  contextual: "Use the setting and the speaker’s purpose to decide which expression fits.",
  comprehension: "Scan for the line that mentions the person, place, time or action in the question.",
};
export function authorLesson(level: LearningLevel, draft: Draft): Lesson {
  const objective: Objective = { id: draft.id + ":core", outcome: draft.outcome, concept: draft.concept, skill: draft.skill, critical: true, requireApplication: draft.requireApplication };
  const key: Key = { objective, level, subject: draft.subject };
  const guided = (drill: Drill, role: CourseQuestion["role"], index: number) => {
    const item = drill(key, role, index);
    const hint = hints[draft.skill];
    return !item.hints.length && hint ? { ...item, hints: [hint] } : item;
  };
  return { id: draft.id, title: draft.title, outcome: draft.outcome, kind: draft.kind, minutes: draft.minutes ?? 8, objectives: [objective], group: draft.group,
    requires: draft.requires ?? [], references: [...new Set(draft.references ?? [])], blocks: draft.blocks,
    questions: [guided(draft.recall, "recall", 0), guided(draft.apply, "apply", 1), guided(draft.repair, "repair", 2),
      ...(draft.practice ?? []).map((drill, index) => drill(key, "apply", index + 3))],
    assessment: [draft.check(key, "assessment", 0), draft.alternate(key, "assessment", 1)] };
}

export function lessonGuide(course: Course, id: string) {
  const lesson = course.chapters.flatMap(chapter => chapter.lessons).find(item => item.id === id);
  if (!lesson) return;
  const note = lesson.blocks.find(block => block.kind === "explanation");
  const example = lesson.blocks.find(block => block.kind === "example" || block.kind === "dialogue" || block.kind === "passage");
  return { title: lesson.title, blocks: [note, example].filter(block => block !== undefined) };
}

export function courseRoadmap(course: Course): CourseRoadmap {
  const { id, version, level, title, description, preview, playablePreview, earlyAccess, finalTitle } = course;
  return { id, version, level, title, description, preview, playablePreview, earlyAccess, finalTitle, hasFinal: course.completeEdition, chapters: course.chapters.map(chapter => ({
    id: chapter.id, title: chapter.title, outcome: chapter.outcome, challenge: chapter.challenge, checkpointTitle: chapter.checkpointTitle,
    practiceMinutes: chapter.practiceMinutes, checkpointMinutes: chapter.checkpointMinutes, placement: chapter.placement,
    lessons: chapter.lessons.map(({ id, title, outcome, minutes, kind, objectives, requires, group }) => ({ id, title, outcome, minutes, kind, objectives, requires, group })),
  })) };
}

export function testedLessons(chapter: Chapter) {
  const ids = chapter.assessmentLessons;
  return ids ? chapter.lessons.filter(lesson => ids.includes(lesson.id)) : chapter.lessons;
}

export function validateCourse(course: Course) {
  const lessons = course.chapters.flatMap(chapter => chapter.lessons);
  const byId = new Map(lessons.map(lesson => [lesson.id, lesson]));
  const order = new Map(lessons.map((lesson, index) => [lesson.id, index]));
  const objectives = new Set(lessons.flatMap(lesson => lesson.objectives.map(objective => objective.id)));
  if (byId.size !== lessons.length || new Set(course.chapters.map(chapter => chapter.id)).size !== course.chapters.length) throw new Error(`Duplicate curriculum identifiers in ${course.id}.`);
  const visited = new Set<string>();
  function visit(id: string, path: Set<string>) {
    if (path.has(id)) throw new Error(`Circular prerequisite at ${id}.`);
    if (visited.has(id)) return;
    const lesson = byId.get(id);
    if (!lesson) throw new Error(`Missing prerequisite ${id}.`);
    for (const dependency of lesson.requires) visit(dependency, new Set([...path, id]));
    visited.add(id);
  }
  for (const [index, lesson] of lessons.entries()) {
    visit(lesson.id, new Set());
    if (lesson.requires.some(id => order.get(id)! >= index)) throw new Error(`Prerequisite must precede ${lesson.id}.`);
    if (lesson.blocks.length < 2 || lesson.questions.length < 3 || lesson.assessment.length < 2) throw new Error(`Incomplete content in ${lesson.id}.`);
    const prompts = [...lesson.questions, ...lesson.assessment].map(item => item.question.prompt);
    if (prompts.length !== new Set(prompts).size) throw new Error(`Repeated prompt in ${lesson.id}.`);
    if (lesson.questions.length > 24 || lesson.assessment.some(item => !assessmentAudioAllowed(item.question.audioExercise))) throw new Error(`Invalid activity bank in ${lesson.id}.`);
  }
  for (const chapter of course.chapters) {
    if (!chapter.lessons.length || !testedLessons(chapter).length || testedLessons(chapter).length > 24 || chapter.practiceAudio?.some(item => !item.question.audioExercise?.optional || !objectives.has(item.objective))) {
      throw new Error(`Invalid assessment coverage in ${chapter.id}.`);
    }
  }
  if (course.final.length > 24 || course.final.some(item => !objectives.has(item.objective) || !assessmentAudioAllowed(item.question.audioExercise))) throw new Error(`Invalid final assessment in ${course.id}.`);
  if (course.completeEdition && (!course.final.length || !course.chapters.every(chapter => course.final.some(item => chapter.lessons.some(lesson => lesson.objectives.some(obj => obj.id === item.objective)))))) {
    throw new Error(`Every chapter must contribute to the final assessment in ${course.id}.`);
  }
}
