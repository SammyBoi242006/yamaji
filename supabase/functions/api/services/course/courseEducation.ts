import type { AssessmentIntent } from "../../../_shared/education.ts";
import type { LearningSubject } from "../../../_shared/learning.ts";
import type { Skill } from "../../../_shared/smart.ts";
import { publicationIssues, validateBank, type ValidationContext } from "./contentValidation.ts";
import { semanticIntents, type AssessmentItem, type LearningObjective } from "./education.ts";
import type { Course, CourseQuestion } from "./model.ts";

export function legacyIntent(item: CourseQuestion): AssessmentIntent {
  const { question: q, policy } = item;
  if (q.skill === "dictation") return "dictation";
  if (q.skill === "listeningComprehension") return "listening_comprehension";
  if (q.skill === "auditoryRecognition") return "auditory_recognition";
  if (q.skill === "comprehension") return "reading_comprehension";
  if (q.input === "choice") {
    if (q.concept.startsWith("course:kana:") || q.skill === "discrimination") return "visual_recognition";
    return q.subject === "Grammar" ? "grammar_recognition" : "semantic_recognition";
  }
  if (q.skill === "reading") return q.subject === "Kanji" ? "kanji_reading" : "kana_recall";
  if (q.skill === "spelling") return "kanji_production";
  if (q.input === "order") return "sentence_ordering";
  if (q.skill === "construction") return "sentence_production";
  if (policy.format === "text" && policy.english?.length && policy.evidence.semantic === q.skill) return "semantic_recall";
  if (q.skill === "particle" || q.skill === "conjugation" || q.skill === "formation") return "grammar_production";
  if (q.responseStyle === "japanese-sentence") return "practical_response";
  return q.skill === "production" ? "vocabulary_production" : "semantic_recall";
}

export function scopeLegacy(item: CourseQuestion): CourseQuestion {
  if (item.education) return item;
  return { ...item, education: { legacy: true, id: item.question.template, version: item.question.version,
    family: item.objective + ":" + legacyIntent(item), objective: item.objective,
    concepts: [item.question.concept], intent: legacyIntent(item) } };
}

type Source = { objective: LearningObjective; subject: LearningSubject };
export type EducationalContent = {
  objectives: readonly Source[];
  assessments: AssessmentItem[];
  audio: ValidationContext["audioAvailable"];
  threshold?: number;
};

export function compileAssessment(item: AssessmentItem, source: Source, role: CourseQuestion["role"] = "assessment"): CourseQuestion {
  const { objective, subject } = source;
  const explanation = item.feedback.explanation;
  const skill: Skill = item.mode === "choice" && !["contextual", "comprehension", "listeningComprehension", "auditoryRecognition", "discrimination"].includes(objective.skill)
    ? "recognition" : objective.skill;
  // Store shuffled options and their numeric keys together in the existing assignment snapshot.
  const options = item.mode === "choice" ? [...item.options] : [];
  for (let index = options.length - 1; index > 0; index--) {
    const swap = Math.floor(Math.random() * (index + 1));
    [options[index], options[swap]] = [options[swap], options[index]];
  }
  const tiles = item.mode === "choice" ? options.map(option => option.text) : item.mode === "text" ? [] : item.tiles;
  const policy: CourseQuestion["policy"] = item.mode === "text" ? { format: "text", answer: item.answer.text, evidence: {},
    explanation } : item.mode === "choice" ? { format: "choice", options: tiles, correct: String(options.findIndex(option => option.id === item.correct)), explanation }
    : { format: "order", options: tiles, correct: item.sequence, alternatives: item.alternatives, explanation };
  const audio = item.media?.exercise;
  return { objective: objective.id, role, source: "authored", education: item, policy, prerequisites: item.prerequisites,
    audioNote: item.media && { transcript: item.media.transcript, meaning: item.media.meaning, lines: item.media.lines },
    presentation: item.mode === "matching" && item.slots ? { kind: "matching", cues: item.slots }
      : item.intent === "reading_comprehension" ? { kind: "reading" } : undefined,
    hints: item.hints.map(hint => hint.text),
    question: {
      template: item.id, version: item.version, concept: item.concepts[0], skill, level: "N5", subject, title: objective.outcome,
      difficulty: item.cognitiveDemand, prompt: item.prompt, context: item.context, instruction: item.instruction,
      input: item.mode === "choice" || item.mode === "text" ? item.mode : "order",
      options: item.mode === "choice" ? options : tiles.length ? tiles.map((text, index) => ({ id: String(index), text })) : undefined, audioExercise: audio,
      responseStyle: item.mode === "text" && !semanticIntents.has(item.intent) &&
        ["sentence_production", "practical_response", "dictation"].includes(item.intent) ? "japanese-sentence" : undefined,
    } };
}

export function curriculumValidation(course: Course, content: EducationalContent): ValidationContext {
  const objectives = new Map<string, LearningObjective>();
  const nodes = (chapter: Course["chapters"][number]) => chapter.milestone ? [...chapter.lessons, chapter.milestone] : chapter.lessons;
  const chapterByNode = new Map(course.chapters.flatMap(chapter => nodes(chapter).map(lesson => [lesson.id, chapter.id] as const)));
  const lessons = course.chapters.flatMap(nodes);
  const position = new Map(lessons.map((lesson, index) => [lesson.id, index]));
  const learnedAt = new Map<string, number>();
  lessons.forEach((lesson, index) => {
    for (const concept of [...lesson.references, ...lesson.objectives.map(goal => goal.concept)]) {
      if (!learnedAt.has(concept)) learnedAt.set(concept, index);
    }
  });
  const repeated = new Set<string>();
  for (const { objective } of content.objectives) {
    const link = objective.curriculum;
    if (objectives.has(objective.id)) repeated.add(objective.id);
    if (link.course === course.id && link.version === course.version && link.level === course.level &&
        chapterByNode.get(link.node) === (link.section === "first-steps" ? link.unit : link.section) &&
        (link.section === "first-steps" || link.unit === link.node))
      objectives.set(objective.id, objective);
  }
  for (const duplicate of repeated) objectives.delete(duplicate);
  return {
    objectives, concepts: new Set(learnedAt.keys()), threshold: content.threshold, audioAvailable: content.audio,
    assessmentIds: new Set(content.assessments.map(item => item.id)),
    introduced: (goal, concept) => (learnedAt.get(concept) ?? Infinity) <= (position.get(goal.curriculum.node) ?? -1),
    hasInstruction: goal => !!lessons[position.get(goal.curriculum.node) ?? -1]?.blocks.length ||
      course.chapters.some(chapter => chapter.milestone?.id === goal.curriculum.node && chapter.lessons.some(lesson => lesson.blocks.length)),
    teachingExamples: goal => lessons[position.get(goal.curriculum.node) ?? -1]?.blocks.flatMap(block => "japanese" in block ? [block.japanese] : []) ?? [],
  };
}

type Approved = { item: AssessmentItem; source: Source };
const approvedBanks = new WeakMap<Course, ReadonlyMap<string, Approved[]>>();
export function educationalBank(course: Course, node: string) {
  const content = course.educationalContent;
  if (course.level !== "N5" || !content) return [];
  let bank = approvedBanks.get(course);
  if (!bank) {
    const context = curriculumValidation(course, content);
    const accepted = new Map<string, Map<string, Approved>>();
    for (const { item, issues } of validateBank(content.assessments, context)) {
      if (publicationIssues(item, context, issues).length) continue;
      const goal = context.objectives.get(item.objective)!;
      const source = content.objectives.find(entry => entry.objective === goal)!;
      const group = accepted.get(goal.curriculum.node) ?? new Map<string, Approved>();
      if ((group.get(item.id)?.item.version ?? 0) < item.version) group.set(item.id, { item, source });
      accepted.set(goal.curriculum.node, group);
    }
    bank = new Map([...accepted].map(([key, entries]) => [key, [...entries.values()]]));
    approvedBanks.set(course, bank);
  }
  return bank.get(node)?.map(({ item, source }) => compileAssessment(item, source, "apply")) ?? [];
}

export type Withdrawal = { id: string; version: number; reason: string; ticket: string };
export function withdrawn(question: CourseQuestion, withdrawals: readonly Withdrawal[] = []) {
  return withdrawals.some(entry => entry.id === question.question.template && entry.version === question.question.version);
}
