import { courseById, referencesFor } from "./catalog.ts";
import { curriculumValidation, legacyIntent } from "./courseEducation.ts";
import { publicationIssues, validateBank } from "./contentValidation.ts";
import { benchmark } from "./fixtures/educationalBenchmark.ts";
import { legacyCorrections } from "./legacyCorrections.ts";
import type { Course, CourseQuestion } from "./model.ts";
import { authored } from "../smart/questions.ts";

function counts<T>(items: T[], key: (item: T) => string) {
  const result: Record<string, number> = Object.create(null);
  for (const item of items) {
    const bucket = key(item);
    result[bucket] = (result[bucket] ?? 0) + 1;
  }
  return result;
}
const fold = (text: string) => text.normalize("NFKC").trim().toLowerCase().replace(/\s+/gu, " ");
const format = ({ question, policy }: CourseQuestion) => question.audioExercise?.kind ?? policy.format;
function reference({ policy }: CourseQuestion) {
  if (policy.format === "choice") return policy.options[Number(policy.correct)];
  if (policy.format === "order") return policy.correct.map(id => policy.options[Number(id)]).join("");
  return policy.answer;
}

function audit(course: Course) {
  const lessons = course.chapters.flatMap(chapter => chapter.lessons);
  const items = [...course.chapters.flatMap(chapter => [
    ...chapter.lessons.flatMap(lesson => [...lesson.questions, ...lesson.assessment]), ...(chapter.practiceAudio ?? []),
  ]), ...course.final];
  const key = (item: CourseQuestion) => [item.question.template, item.question.version].join("@");
  const duplicateIdentifiers = Object.entries(counts(items, key)).filter(([, count]) => count > 1);
  const duplicateQuestions = Object.entries(counts(items, item => [item.question.prompt, item.question.context ?? "", reference(item) ?? ""].map(fold).join("|")))
    .filter(([, count]) => count > 1);
  const repeatedPrompts = Object.entries(counts(items, item => fold(item.question.prompt))).filter(([, count]) => count > 1);
  const duplicateOptions = items.filter(item => item.policy.format === "choice" && new Set(item.policy.options.map(fold)).size !== item.policy.options.length).map(key);
  const missingExplanations = items.filter(item => !item.policy.explanation.trim()).map(key);
  const missingKeys = items.filter(item => !reference(item)?.trim()).map(key);
  const authoredConcepts = new Set(lessons.flatMap(lesson => [...lesson.references, ...lesson.objectives.map(goal => goal.concept)]));
  const references = lessons.flatMap(lesson => referencesFor(course.id, lesson.id, course.version));
  const unknownItemConcepts = items.filter(item => !authoredConcepts.has(item.question.concept)).map(key);
  const allAudio = items.filter(item => item.question.audioExercise);
  const deviceOnly = allAudio.filter(item => item.question.audioExercise?.audio.source === "device");
  const ungradedMediaBlocks = lessons.flatMap(lesson => lesson.blocks.filter(block => block.kind === "listening" || block.kind === "speaking"));
  const objectiveIds = new Set(lessons.flatMap(lesson => lesson.objectives.map(goal => goal.id)));
  const without = (predicate: (item: CourseQuestion) => boolean) => [...objectiveIds].filter(id =>
    !items.some(item => item.objective === id && !item.question.audioExercise?.optional && predicate(item)));
  const repeatedWorkedContexts = lessons.flatMap(lesson => {
    const examples = new Set(lesson.blocks.flatMap(block => "japanese" in block ? [fold(block.japanese)] : []));
    return [...lesson.questions, ...lesson.assessment].filter(item => item.question.context && examples.has(fold(item.question.context))).map(key);
  });
  const independentListening = allAudio.filter(item => !item.question.audioExercise?.optional);
  return {
    version: course.version, lessons: lessons.length, checkpoints: course.chapters.length, final: course.completeEdition,
    items: items.length, legacyPublished: course.preview ? 0 : items.length, legacyPreview: course.preview ? items.length : 0,
    requiringIndependentReview: items.length,
    byFormat: counts(items, format), byIntent: counts(items, legacyIntent), byRole: counts(items, item => item.role),
    byDifficulty: counts(items, item => String(item.question.difficulty)), bySkill: counts(items, item => item.question.skill),
    byObjective: counts(items, item => item.objective), inferredFamilies: counts(items, item => item.objective + ":" + legacyIntent(item)),
    duplicateIdentifiers, duplicateQuestions, repeatedPrompts, duplicateOptions, missingExplanations, missingKeys, repeatedWorkedContexts,
    choicesWithoutOptionExplanations: items.filter(item => item.policy.format === "choice").length,
    textWithSingleListedForm: items.filter(({ policy }) => policy.format === "text" && ![...(policy.english ?? []), ...(policy.japanese ?? []), ...(policy.kana ?? [])]
      .some(form => fold(form) !== fold(policy.answer))).map(key),
    objectivesWithoutTeaching: lessons.filter(lesson => !lesson.blocks.length).flatMap(lesson => lesson.objectives.map(goal => goal.id)),
    objectivesWithoutTypedRecall: without(item => item.role === "recall" && item.question.input === "text"),
    objectivesWithoutContextualPractice: without(item => item.role === "apply" && (item.question.context !== undefined || item.question.responseStyle === "japanese-sentence")),
    unknownItemConcepts, authoredPrerequisiteOrder: "Validated by validateCourse on load. Individual surface vocabulary introduction needs manual review.",
    catalogReferenceCounts: counts(references, ref => ref.kind),
    unmappedDatasetReferences: { vocabulary: 674 - new Set(references.filter(ref => ref.kind === "vocabulary").map(ref => ref.ref)).size,
      kanji: 84 - new Set(references.filter(ref => ref.kind === "kanji").map(ref => ref.ref)).size,
      grammar: 81 - new Set(references.filter(ref => ref.kind === "grammar").map(ref => ref.ref)).size },
    audio: { optionalDevice: deviceOnly.filter(item => item.question.audioExercise?.optional).length,
      required: independentListening.length, missingRequired: independentListening.filter(item => item.question.audioExercise?.audio.source === "device").map(key),
      ungradedMediaBlocks: ungradedMediaBlocks.length, transcriptInQuestionDisplay: allAudio
        .filter(item => item.audioNote && [item.question.prompt, item.question.context ?? "", item.question.support ?? ""].some(text =>
          fold(item.audioNote!.transcript).length >= 3 && fold(text).includes(fold(item.audioNote!.transcript)))).map(key) },
  };
}

const published = courseById("japanese-foundations")!;
const preview = courseById(published.id, undefined, true)!;
const context = curriculumValidation(preview, benchmark);
const evaluated = validateBank(benchmark.assessments, context);
const report = {
  catalog: [audit(published), audit(preview)],
  broaderPractice: { authoredN5SmartItems: authored.filter(item => item.question.level === "N5").length,
    generatedPractice: "Inventory varies by learner catalog and preferences. Outside structured Learn." },
  legacyCorrections,
  benchmark: {
    drafts: benchmark.assessments.length, byFormat: counts(benchmark.assessments, item => item.media?.kind ?? item.mode),
    byIntent: counts(benchmark.assessments, item => item.intent),
    structurallyValid: evaluated.filter(entry => !entry.issues.some(issue => issue.severity === "error")).length,
    invalid: evaluated.filter(entry => entry.issues.some(issue => issue.severity === "error")).length,
    eligible: evaluated.filter(({ item, issues }) => !publicationIssues(item, context, issues).length).length,
    findings: evaluated.flatMap(({ item, issues }) => issues.map(issue => ({ item: item.id, ...issue }))),
  },
};
console.log(JSON.stringify(report, null, 2));
if (Deno.args.includes("--check") && (report.catalog.some(edition => edition.duplicateIdentifiers.length ||
  edition.duplicateOptions.length || edition.missingKeys.length || edition.audio.missingRequired.length) ||
  report.benchmark.findings.some(issue => issue.severity === "error" && issue.code !== "missing_audio") ||
  evaluated.some(({ item, issues }) => item.publication.state !== "draft" || issues.some(issue => issue.code === "missing_audio") !== !!item.media))) {
  Deno.exitCode = 1;
}
