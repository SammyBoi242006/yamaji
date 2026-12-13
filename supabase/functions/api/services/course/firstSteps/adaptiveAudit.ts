import { firstSteps } from "./index.ts";
import { applicableDimensions, chooseLearnActivity, makeLearnPlan } from "../adaptive.ts";
import type { SmartPreferences } from "../../../../_shared/smart.ts";

const { course, content, validation } = firstSteps;
const ids = new Set(validation.filter(entry => entry.issues.some(issue => issue.code === "missing_audio")).map(entry => entry.item.id));
const groups = new Map<string, typeof content.assessments>();
for (const item of content.assessments) {
  const group = groups.get(item.objective) ?? [];
  group.push(item);
  groups.set(item.objective, group);
}
const coverage = [...groups].map(([objective, items]) => {
  const available = items.filter(item => !ids.has(item.id));
  return { objective, dimension: items[0].intent, authored: items.length, eligibleForIndependentPreview: available.length,
    authoredFamilies: new Set(available.map(item => item.family)).size, missingAudio: items.length - available.length };
});
const bank = course.chapters.flatMap(chapter => [...chapter.lessons.flatMap(lesson => lesson.questions), ...chapter.milestone!.assessment]);
const concerns = {
  objectivesWithoutAnEligibleAssessment: coverage.filter(item => !item.eligibleForIndependentPreview),
  objectivesWithoutAnEligibleAlternative: coverage.filter(item => item.eligibleForIndependentPreview === 1),
  objectivesWithOneEligibleFamily: coverage.filter(item => item.authoredFamilies === 1),
};
const node = course.chapters[1].lessons[4];
const settings = { sessionMinutes: 10, prioritizeReviews: true } as SmartPreferences;
const taught = course.chapters.flatMap(chapter => chapter.lessons.flatMap(lesson => lesson.references));
const plan = makeLearnPlan(course, node.id, "first-words", node.questions, settings, [], [], taught);
const clock = Date.UTC(2026, 11, 12);
const benchmarkIterations = 1_000;
for (let index = 0; index < 100; index++) chooseLearnActivity(node.questions, plan, [], [], false, clock);
const start = performance.now();
for (let index = 0; index < benchmarkIterations; index++) chooseLearnActivity(node.questions, plan, [], [], false, clock);
const elapsed = performance.now() - start;
const decision = chooseLearnActivity(node.questions, plan, [], [], false, clock);
console.log(JSON.stringify({
  environment: "development fixture", authored: content.assessments.length, nodes: 12,
  learningObjectives: coverage.length, findings: concerns,
  applicableDimensions: Object.fromEntries([...applicableDimensions(bank)].map(([concept, intents]) => [concept, [...intents]])),
  decision: { reason: decision.reason, activity: decision.candidate?.question.template, ...decision.trace },
  plannerTiming: { iterations: benchmarkIterations, candidates: node.questions.length, elapsedMs: elapsed },
}, null, 2));
