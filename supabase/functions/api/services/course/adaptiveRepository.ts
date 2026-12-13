import type { SupabaseClient } from "npm:@supabase/supabase-js@2";
import type { CourseProgress, EvidenceSummary } from "../../../_shared/course.ts";
import type { SmartPreferences } from "../../../_shared/smart.ts";
import { observe, type LearnObservation } from "../smart/learnEvidence.ts";
import { targetKey } from "../smart/policy.ts";
import { result } from "../smart/repository.ts";
import { adaptivePolicy, makeLearnPlan, reviewLimit, type LearnDue } from "./adaptive.ts";
import { publishedVersions } from "./catalog.ts";
import { scopeLegacy, withdrawn } from "./courseEducation.ts";
import { correctLegacy } from "./legacyCorrections.ts";
import type { Course, CourseQuestion, Lesson } from "./model.ts";
import type { Target } from "./progression.ts";

export async function prepareLearnPlan(db: SupabaseClient, learner: string, course: Course, target: Target, lesson: Lesson,
  required: CourseQuestion[], state: CourseProgress, settings: SmartPreferences, prior: EvidenceSummary | undefined, now: number) {
  const chapter = course.chapters.find(item => item.id === target.chapter);
  const passed = (id: string) => ["completed", "skipped_by_assessment"].includes(state.lessons[id]);
  const taughtBefore = course.chapters.flatMap(item => item.lessons).filter(item => item.id !== lesson.id && passed(item.id));
  const introduced = [...new Set([...taughtBefore, lesson].flatMap(item => [...item.references, ...item.objectives.map(goal => goal.concept)]))];
  // Review the same assessed dimension only. Candidates come from eligible authored lesson practice.
  const earlier = !course.preview && settings.prioritizeReviews && !prior?.needsWork.length
    ? (chapter?.lessons ?? []).filter(item => item.id !== lesson.id && passed(item.id)).flatMap(item => item.questions).map(correctLegacy)
      .filter(item => item.policy.format === "text" && item.role !== "repair" && !item.question.audioExercise &&
        lesson.references.includes(item.question.concept) && !withdrawn(item, course.withdrawals)).map(scopeLegacy) : [];
  const concepts = [...new Set([...required, ...earlier].map(item => item.question.concept))];
  if (!concepts.length) return { bank: required, plan: makeLearnPlan(course, target.id, target.chapter, required, settings, [], [], introduced, prior) };
  const [observations, reviews] = await Promise.all([
    db.rpc("learn_evidence", { p_learner: learner, p_course: course.id, p_version: course.version, p_preview: !!course.preview,
      p_published: publishedVersions(course.id), p_concepts: concepts, p_limit: adaptivePolicy.history }),
    course.preview || !settings.prioritizeReviews ? Promise.resolve({ data: [], error: null }) : db.from("smart_reviews")
      .select("concept,skill,due_at").eq("learner_id", learner).in("concept", concepts).lte("due_at", new Date(now).toISOString())
      .order("due_at").limit(adaptivePolicy.regularBudget),
  ]);
  const due = result<LearnDue[]>(reviews);
  const history: LearnObservation[] = (result<Parameters<typeof observe>[0][] | null>(observations) ?? []).flatMap(row => {
    const recorded = observe(row);
    return recorded ? [recorded] : [];
  });
  const targets = new Set(due.map(row => targetKey(row.concept, row.skill)));
  const existing = new Set(required.map(item => targetKey(item.question.concept, item.question.skill)));
  const reviewByTarget = new Map<string, CourseQuestion>();
  for (const item of earlier) {
    const key = targetKey(item.question.concept, item.question.skill);
    if (targets.has(key) && !existing.has(key) && !reviewByTarget.has(key)) reviewByTarget.set(key, { ...item, courseReview: true });
  }
  const extra = [...reviewByTarget.values()].slice(0, Math.min(reviewLimit(settings.learnMinutes ?? settings.sessionMinutes), adaptivePolicy.regularBudget - required.length));
  const bank = [...required, ...extra];
  return { bank, plan: makeLearnPlan(course, target.id, target.chapter, bank, settings, history, due, introduced, prior) };
}
