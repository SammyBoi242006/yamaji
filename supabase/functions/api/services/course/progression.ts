import { testedLessons } from "./model.ts";
import type { Completion, CourseProgress, EvidenceSummary, Objective } from "../../../_shared/course.ts";
import type { Grade } from "./service.ts";
import type { Course, CourseQuestion } from "./model.ts";
import { placedLessons } from "./firstSteps/progress.ts";

export type CompletedRun = { target: string; kind: "lesson" | "checkpoint" | "challenge" | "final"; result?: EvidenceSummary | null; version?: number };
export type Target = { id: string; title: string; kind: CompletedRun["kind"]; chapter?: string };

export function summarize(outcomes: Grade[], objectives: Objective[], kind: Target["kind"], prior: string[] = []): EvidenceSummary {
  outcomes = outcomes.filter(outcome => !outcome.ungraded && !outcome.question.courseReview && !outcome.question.question.audioExercise?.optional);
  const correct = outcomes.filter(answer => answer.correct).length;
  const passedObjectives = new Set(prior);
  for (const objective of objectives) {
    const scoped = outcomes.filter(answer => answer.question.objective === objective.id);
    const all = scoped.filter(answer => answer.correct && !answer.assistedInput);
    const applied = all.some(answer => answer.question.role === "apply" && answer.question.question.input !== "choice" && answer.independent !== false);
    if (kind === "lesson" ? all.length >= 2 && (objective.requireApplication ? applied : all.some(answer => answer.question.role !== "repair")) : all.length >= (objective.id.startsWith("mock-") ? 4 : 1)) passedObjectives.add(objective.id);
  }
  const needsWork = objectives.map(goal => goal.id).filter(id => !passedObjectives.has(id));
  const coverage = outcomes.length ? correct / outcomes.length : 0;
  const summary: EvidenceSummary = { correct, total: outcomes.length, passed: outcomes.length > 0 && needsWork.length === 0 && (kind === "lesson" || coverage >= 0.8),
    demonstrated: [...passedObjectives], needsWork, accuracy: Math.round(100 * coverage) };
  if (kind === "final") {
    const groups = new Map<Grade["question"]["question"]["skill"], NonNullable<EvidenceSummary["skills"]>[number]>();
    for (const { question: { question }, correct, independent } of outcomes) {
      const group = groups.get(question.skill) ?? { skill: question.skill, correct: 0, total: 0, independent: 0 };
      group.correct += Number(correct);
      group.total++;
      if (correct && independent !== false && question.input !== "choice") group.independent++;
      groups.set(question.skill, group);
    }
    summary.skills = [...groups.values()];
  }
  return summary;
}

export function courseProgress(course: Course, enroll: boolean, runs: CompletedRun[], due: number, active?: CourseProgress["active"]): CourseProgress {
  const lessons: Record<string, Completion> = {};
  const chapters = new Set<string>();
  const previewMilestones = new Set<string>();
  for (const run of runs) {
    if (!run.result) continue;
    if ((course.id === "n5-speaking-preview" || course.id === "n5-japanese") && run.kind === "checkpoint" && !run.result.passed) {
      const section = course.chapters.find(item => run.target === "checkpoint:" + item.id);
      if (section && !chapters.has(section.id)) {
        const weak = new Set(run.result.needsWork);
        for (const lesson of section.lessons)
          if (lesson.objectives.some(goal => weak.has(goal.id))) lessons[lesson.id] = "needs_reinforcement";
      }
    }
    if (run.kind === "lesson") {
      if (run.result.passed) lessons[run.target] = "completed";
      else if (!lessons[run.target]) lessons[run.target] = "needs_reinforcement";
    } else if (run.result.passed && (run.kind === "checkpoint" || run.kind === "challenge")) {
      const chapter = course.chapters.find(item => run.target === `${run.kind}:${item.id}`);
      if (!chapter) continue;
      if (course.playablePreview && chapter.milestone) {
        previewMilestones.add(chapter.id);
        const scope = chapter.placement ? course.chapters.slice(0, course.chapters.indexOf(chapter) + 1).flatMap(item => item.lessons) : chapter.lessons;
        for (const id of placedLessons(scope, chapter.milestone, run.result.demonstrated, !!chapter.placement))
          if (lessons[id] !== "completed") lessons[id] = "skipped_by_assessment";
        continue;
      }
      const covered = new Set(run.result.demonstrated);
      const required = testedLessons(chapter);
      const coveredLessons = required.filter(lesson => lesson.objectives.every(goal => covered.has(goal.id)));
      if (coveredLessons.length === required.length) chapters.add(chapter.id);
      if (run.kind === "challenge") for (const lesson of coveredLessons) if (lessons[lesson.id] !== "completed") lessons[lesson.id] = "skipped_by_assessment";
    }
  }
  const ids = course.chapters.flatMap(chapter => chapter.lessons.map(lesson => lesson.id));
  const passed = (id: string) => lessons[id] === "completed" || lessons[id] === "skipped_by_assessment";
  if (course.playablePreview) for (const chapter of course.chapters)
    if (previewMilestones.has(chapter.id) && chapter.lessons.every(lesson => passed(lesson.id))) chapters.add(chapter.id);
  const currentChapter = course.chapters.find(chapter => !chapters.has(chapter.id));
  const finalPassed = chapters.size === course.chapters.length && runs.some(row => row.kind === "final" && row.result?.passed &&
    (!course.requireCurrentFinal || row.version === course.version));
  const next = active?.target ?? (currentChapter ? currentChapter.lessons.find(lesson => !passed(lesson.id))?.id ?? `checkpoint:${currentChapter.id}`
    : course.completeEdition && !finalPassed ? "final" : undefined);
  const possible = ids.length + course.chapters.length + Number(course.completeEdition);
  const checkpointCount = course.playablePreview ? previewMilestones.size : chapters.size;
  return { enrolled: enroll, lessons, chapters: [...chapters], percent: Math.round(100 * (ids.filter(passed).length + checkpointCount + Number(finalPassed)) / possible),
    due, active, next, finalPassed, previewMilestones: course.playablePreview ? [...previewMilestones] : undefined };
}

export function permitted(course: Course, progress: CourseProgress, target: string): Target | undefined {
  if (target === "final") return course.completeEdition && course.chapters.every(chapter => progress.chapters.includes(chapter.id)) ?
    { id: target, kind: "final", title: course.finalTitle ?? `${course.level} final assessment` } : undefined;
  const passed = (id: string) => ["completed", "skipped_by_assessment"].includes(progress.lessons[id]);
  for (const [i, chapter] of course.chapters.entries()) {
    if (i > 0 && !progress.chapters.includes(course.chapters[i - 1].id) && !(chapter.placement && target === `checkpoint:${chapter.id}`)) continue;
    const lesson = chapter.lessons.find(item => item.id === target);
    if (lesson && lesson.requires.every(passed)) return { id: lesson.id, title: lesson.title, kind: "lesson", chapter: chapter.id };
    if (target === `checkpoint:${chapter.id}` && (course.playablePreview || chapter.lessons.every(item => passed(item.id)))) return { id: target, title: chapter.checkpointTitle ?? `${chapter.title} checkpoint`, kind: "checkpoint", chapter: chapter.id };
    if (target === `challenge:${chapter.id}` && chapter.challenge) return { id: target, title: `${chapter.title} challenge`, kind: "challenge", chapter: chapter.id };
  }
}

export function nextQuestion(bank: CourseQuestion[], seen: Set<string>, failed: Set<string>, kind: Target["kind"]) {
  const available = bank.filter(question => !seen.has(question.question.template));
  if (kind === "lesson") {
    if (available.some(question => question.previewPractice)) {
      const reinforcement = available.find(question => question.reserve && !question.question.previewAudio &&
        (failed.has(question.objective) || failed.has(question.question.concept)));
      return reinforcement ?? available.find(question => !question.reserve);
    }
    const remediation = available.find(question => question.role === "repair" && failed.has(question.objective));
    return remediation ?? available.find(question => question.role !== "repair");
  }
  return available[0];
}
