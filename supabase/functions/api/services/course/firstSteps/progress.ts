import type { EvidenceSummary, Objective } from "../../../../_shared/course.ts";
import type { Course, CourseQuestion, Lesson } from "../model.ts";
import type { Grade } from "../service.ts";
import type { CompletedRun } from "../progression.ts";
import { listeningIntents, withNewChoiceOrder } from "./edition.ts";
import { asKatakana, basics, soundConcept } from "./sectionSounds.ts";

// Local preview coverage policy. Publication remains governed by the Phase 4 review rubric.
export const milestoneAccuracy = 0.8;
const basicForms = new Set([...basics, ...basics.map(asKatakana)].map(soundConcept));
const verificationSample = new Set(Array.from("あかさたなはまやらわアカサタナハマヤラワ").map(soundConcept));

function basicEvidence(item: CourseQuestion) {
  const { education, question: { concept, prompt } } = item;
  if (!basicForms.has(concept) || !education || "legacy" in education || education.concepts.length !== 1) return;
  if (education.intent === "visual_recognition" && education.mode === "choice" && education.family.startsWith("first-steps.b.") &&
    (prompt.startsWith("Which character represents ") || prompt.includes("particle chart form")))
    return concept + ":visual";
  if (education.intent === "kana_recall" && education.mode === "text" && education.family.startsWith("first-steps.d.") &&
    (prompt.startsWith("Type the ") || prompt.includes("particle chart form"))) return concept + ":recall";
}

export function sectionAssessmentCredit(course: Course, bank: CourseQuestion[], history: CompletedRun[]) {
  const evidence = new Set<string>();
  for (const chapter of course.chapters.slice(0, -1)) {
    const passed = history.find(run => run.target === "checkpoint:" + chapter.id && run.result?.passed);
    if (!passed?.result) continue;
    const demonstrated = new Set(passed.result.demonstrated);
    for (const candidate of chapter.milestone?.assessment ?? []) {
      const key = basicEvidence(candidate);
      if (key && demonstrated.has(candidate.objective)) evidence.add(key);
    }
  }
  return [...new Set(bank.flatMap(item => {
    const key = basicEvidence(item);
    return key && !verificationSample.has(item.question.concept) && evidence.has(key) ? [item.objective] : [];
  }))];
}

export function firstStepsBank(lesson: Lesson, milestone: boolean, prior?: EvidenceSummary | null) {
  const bank = milestone ? lesson.assessment : lesson.questions;
  const focus = new Set(prior?.needsWork ?? []);
  const focused = focus.size ? bank.filter(item => focus.has(item.objective) && !item.beforeTeaching) : bank;
  const chosen = focused.length ? focused : bank;
  // A focused retry starts with the first authored item for each missing goal.
  const selected = focus.size > 0 ? new Set([...focus].flatMap(goal => {
    const question = chosen.find(item => item.objective === goal);
    return question ? [question.question.template] : [];
  })) : new Set<string>();
  // The active snapshot contains its exact option ordering, including after an interrupted run.
  return chosen.map(item => withNewChoiceOrder(selected.has(item.question.template) ? { ...item, reserve: false } : item));
}

function audio(item: CourseQuestion) {
  return !!item.education && listeningIntents.includes(item.education.intent);
}

export function summarizeFirstSteps(outcomes: Grade[], objectives: Objective[], original: CourseQuestion[], milestone: boolean, prior: string[] = []): EvidenceSummary {
  const required = new Set(original.filter(item => !item.beforeTeaching && !item.reserve && !item.question.previewAudio).map(item => item.objective));
  const unverified = objectives.filter(goal => ["auditoryRecognition", "listeningComprehension", "dictation"].includes(goal.skill) &&
    !original.some(item => item.objective === goal.id && audio(item) && !item.question.previewAudio)).map(goal => goal.id);
  const scored = outcomes.filter(entry => !entry.ungraded && !entry.assistedInput && entry.independent !== false &&
    !entry.question.beforeTeaching && !entry.question.reserve && !entry.question.question.previewAudio);
  const demonstrated = new Set(prior);
  for (const entry of outcomes) {
    if (entry.correct && !entry.ungraded && !entry.question.beforeTeaching && !entry.assistedInput && entry.independent !== false &&
      !entry.question.question.previewAudio) demonstrated.add(entry.question.objective);
  }
  const needsWork = [...required].filter(goal => !demonstrated.has(goal));
  const correct = scored.filter(entry => entry.correct).length;
  const accuracy = scored.length ? correct / scored.length : 0;
  const onlyPreviewAudio = original.length > 0 && original.every(item => item.question.previewAudio);
  const passed = onlyPreviewAudio || needsWork.length === 0 && (!milestone || accuracy >= milestoneAccuracy);
  const missingAudio = new Set(unverified);
  const sections = new Map<string, NonNullable<EvidenceSummary["sections"]>[number]>();
  for (const { id, assessmentPart: title } of objectives) {
    if (!title) continue;
    const section = sections.get(title) ?? { title, demonstrated: 0, total: 0, unverified: 0 };
    section.demonstrated += Number(demonstrated.has(id));
    section.total += Number(required.has(id));
    section.unverified += Number(missingAudio.has(id));
    sections.set(title, section);
  }
  return { passed, correct, total: scored.length, accuracy: Math.round(100 * accuracy), demonstrated: [...demonstrated], needsWork, unverified,
    sections: sections.size ? [...sections.values()] : undefined };
}

// Placement can replace teaching when the milestone independently recognises every introduced kana.
// A chart, matching task, broad old completion, or optional listening practice cannot do this.
export function placedLessons(lessons: Lesson[], milestone: Lesson, demonstrated: readonly string[], checkIndependent = false) {
  const covered = new Set(demonstrated);
  const concepts = new Set(milestone.assessment.filter(item => covered.has(item.objective) && item.education?.intent === "visual_recognition")
    .map(item => item.question.concept));
  const recalled = new Set(milestone.assessment.filter(item => covered.has(item.objective) && item.education?.intent === "kana_recall")
    .map(item => item.question.concept));
  return lessons.filter(lesson => lesson.kind === "writing" && lesson.references.length > 0 &&
    lesson.references.every(concept => concepts.has(concept)) &&
    (!checkIndependent || lesson.questions.filter(item => !item.reserve && item.education?.intent === "kana_recall")
      .every(item => recalled.has(item.question.concept)))).map(lesson => lesson.id);
}
