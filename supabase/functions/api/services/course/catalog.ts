import { japanese } from "./n5-course.ts";
import { speakingPreview } from "./n5-c1.ts";
import type { CourseAvailability, CourseReference } from "../../../_shared/course.ts";
import type { LearningLevel } from "../../../_shared/learning.ts";
import { writingChapter } from "./n5-writing.ts";
import { expandedWriting } from "./n5-writing-v2.ts";
import { n5Chapters, n5Final } from "./n5-syllabus.ts";
import { identity, relationships } from "./n5-people.ts";
import { time, places } from "./n5-time-places.ts";
import { routines, shopping } from "./n5-routines-shopping.ts";
import { description, past } from "./n5-description-past.ts";
import { actions, travel } from "./n5-actions-travel.ts";
import { integrated, readinessAssessment } from "./n5-readiness.ts";
import { type Course, validateCourse } from "./model.ts";
import n5References from "./n5-catalog.json" with { type: "json" };
import { firstSteps, sectionOne } from "./firstSteps/index.ts";

const writingEdition: Course = {
  id: "japanese-foundations", version: 1, level: "N5", title: "Japanese Foundations", completeEdition: false,
  description: "Start reading Japanese and build the language you need for familiar everyday situations.",
  chapters: [writingChapter], final: [],
};

const foundationsEdition: Course = { ...writingEdition, version: 2, completeEdition: true, chapters: n5Chapters, final: n5Final };
const optionalAudioEdition: Course = {
  ...foundationsEdition,
  version: 3,
  chapters: n5Chapters.map(chapter => chapter.id !== "writing" ? chapter : {
    ...chapter,
    lessons: chapter.lessons.map(lesson => lesson.id !== "hiragana" ? lesson : {
      ...lesson,
      blocks: [...lesson.blocks, {
        kind: "listening", title: "Hear the five vowels", focus: "Listen for five separate beats.",
        japanese: "あ、い、う、え、お。", english: "The five Japanese vowel sounds, in order.", audio: "あ、い、う、え、お。",
      }, {
        kind: "speaking", title: "Say ねこ aloud", focus: "Say the two beats, ね・こ, at an even pace.",
        japanese: "ねこ", english: "Cat", audio: "ねこ",
      }],
    }),
  }),
};
const published = [japanese, writingEdition, foundationsEdition, optionalAudioEdition];
export const publishedVersions = (id: string) => published.filter(item => item.id === id).map(item => item.version);
const writingBlueprint: Course = {
  ...optionalAudioEdition, version: 4, preview: true,
  chapters: [expandedWriting, ...optionalAudioEdition.chapters.slice(1).map(chapter => ({ ...chapter,
    lessons: chapter.lessons.map(lesson => ({ ...lesson, requires: lesson.requires.map(id => id === "long-vowels" ? "kana-spoken-mission" : id) })),
  }))],
  final: optionalAudioEdition.final.map(item => {
    const replacement = item.objective === "katakana:core" ? "kata-voiced:core"
      : item.objective === "hiragana:core" ? "hira-voiced:core" : item.objective;
    return { ...item, objective: replacement };
  }),
};
const expandedChapters = [expandedWriting, identity, relationships, time, places, routines, shopping, description, past, actions, travel, integrated];
const expandedPreview: Course = {
  ...writingBlueprint, version: 5, chapters: expandedChapters, final: readinessAssessment(expandedChapters),
  finalTitle: "Final readiness assessment", requireCurrentFinal: true,
};
const versions = [...published, writingBlueprint, expandedPreview];
versions.forEach(validateCourse);
export function courseById(id: string, version?: number, preview = false) {
  if (id === speakingPreview.id) return version === speakingPreview.version || (version === undefined && preview) ? speakingPreview : undefined;
  if (id === firstSteps.course.id) {
    if (version === firstSteps.course.version) return firstSteps.course;
    if (version === sectionOne.course.version || version === undefined && preview) return sectionOne.course;
    return undefined;
  }
  const editions = version !== undefined || preview ? versions : published;
  return editions.findLast(course => course.id === id && (version === undefined || course.version === version));
}
export function availability(firstStepsEnabled: boolean, includeJapanese = false): CourseAvailability[] {
  return ([
    ["N5", "First Steps"], ["N4", "Everyday Japanese"], ["N3", "Independent Japanese"],
    ["N2", "Advanced Japanese"], ["N1", "Japanese Mastery"],
  ] as const).map(([level, title]) => {
    if (includeJapanese && level === "N5") return {level, title:japanese.title, available:true, courseId:japanese.id};
    const course = level === "N5" && firstStepsEnabled ? firstSteps.course : undefined;
    return { level, title, available: !!course, courseId: course?.id };
  });
}

const referencesByCourse: Record<string, Record<string, CourseReference[]>> = {
  "japanese-foundations": n5References.lessons as Record<string, CourseReference[]>,
};
const vocabulary = new Map(Object.values(referencesByCourse[writingBlueprint.id]).flat()
  .filter(entry => entry.kind === "vocabulary").map(entry => ["word:" + entry.label, entry]));
referencesByCourse[japanese.id] = Object.fromEntries(japanese.chapters.flatMap(chapter =>
  chapter.lessons.map(lesson => [lesson.id, lesson.references.flatMap(key => vocabulary.get(key) ?? [])])));
const expandedReferenceTargets: Record<string, string> = {
  hiragana: "hira-workshop", katakana: "kata-r-w", voicing: "kata-voiced", "small-kana": "hira-timing", "long-vowels": "kata-combinations",
};
const movedExamples: Record<string, string> = {
  "ねこ": "hira-n-h", "ほん": "hira-r-w", "かぎ": "hira-voiced", "カメラ": "kata-r-w", "ホテル": "kata-r-w",
  "パン": "kata-voiced", "バス": "kata-voiced", "ペン": "kata-voiced", "ラジオ": "kata-voiced",
  "こんにちは": "kana-spoken-mission", "こんばんは": "kana-spoken-mission", "おはよう": "kana-spoken-mission", "ありがとう": "kana-spoken-mission", "すみません": "kana-spoken-mission",
};
const expandedReferences: Record<string, CourseReference[]> = {};
for (const [lesson, entries] of Object.entries(referencesByCourse[writingBlueprint.id])) {
  for (const entry of entries) {
    const target = (entry.reading && movedExamples[entry.reading]) || movedExamples[entry.label] || expandedReferenceTargets[lesson] || lesson;
    (expandedReferences[target] ??= []).push(entry);
  }
}
const expandedDestinations: Record<string, string> = {
  greetings: "intro-greetings", "identity-desu": "intro-sentence", "identity-questions": "intro-questions",
  family: "people-family", possession: "people-possession", together: "people-count",
  numbers: "time-basic-numbers", calendar: "time-dates", clock: "time-clock",
  demonstratives: "places-this-that", existence: "places-aru", "location-reading": "places-positions",
  "polite-present": "routine-masu", "object-place": "routine-object", "routine-reading": "routine-mission", "contextual-verbs": "routine-frequency",
  "food-orders": "food-order", prices: "food-prices", preferences: "food-likes",
  "i-adjectives": "describe-i", "na-adjectives": "describe-na", comparison: "describe-compare",
  "polite-past": "past-mashita", "past-description": "describe-past", "past-reading": "past-diary",
  "te-forms": "connect-te-godan", "te-requests": "connect-requests", "actions-in-progress": "connect-ongoing",
  destinations: "travel-motion", directions: "travel-directions", "travel-plan": "travel-public",
  "make-plans": "travel-invite", notices: "review-reading", "integrated-production": "review-integrated-mission",
};
const authoredReferenceTargets = new Map<string, string>();
for (const chapter of expandedChapters) for (const lesson of chapter.lessons) {
  for (const key of [...lesson.references, ...lesson.objectives.map(item => item.concept)]) {
    if (!authoredReferenceTargets.has(key)) authoredReferenceTargets.set(key, lesson.id);
  }
}
const completeReferences: Record<string, CourseReference[]> = {};
for (const [previous, entries] of Object.entries(expandedReferences)) {
  for (const entry of entries) {
    const key = entry.kind === "vocabulary" ? "word:" + entry.label : entry.kind + ":" + entry.ref;
    const target = authoredReferenceTargets.get(key) ?? expandedDestinations[previous] ?? previous;
    (completeReferences[target] ??= []).push(entry);
  }
}
export const referencesFor = (id: string, lesson: string, version?: number) =>
  (id === expandedPreview.id && version === expandedPreview.version ? completeReferences
    : id === writingBlueprint.id && version === writingBlueprint.version ? expandedReferences : referencesByCourse[id])?.[lesson] ?? [];

export function audioPracticeFor(level: LearningLevel, weak: ReadonlySet<string>) {
  if (!weak.size) return [];
  const current = versions.filter(course => course.level === level).at(-1);
  return current?.chapters.flatMap(chapter => chapter.lessons.flatMap(lesson => lesson.questions.filter(({ question }) =>
    question.audioExercise?.optional && weak.has(question.concept + "|" + question.skill)))) ?? [];
}
