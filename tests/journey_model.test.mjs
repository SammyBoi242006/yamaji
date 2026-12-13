import assert from "node:assert/strict";
import { test } from "node:test";
import { buildJourney, nodeState } from "../src/journey/model.ts";
// The catalog and progression modules use the Edge Function's separate TypeScript settings.
const courseSource = new URL("../supabase/functions/api/services/course/", import.meta.url);
const { courseById } = await import(new URL("catalog.ts", courseSource).href);
const { courseRoadmap } = await import(new URL("model.ts", courseSource).href);
const { courseProgress, permitted } = await import(new URL("progression.ts", courseSource).href);

const edition = courseById("japanese-foundations");
const course = courseRoadmap(edition);
const units = buildJourney(course).flatMap(section => section.units);
const first = units[0];
const [hiragana, katakana, voicing] = first.nodes;
const passing = (targets, kind = "lesson") => targets.map(target => ({
  kind, target, result: { passed: true, demonstrated: [] },
}));

test("published journey preserves inventory and legacy targets", () => {
  const all = units.flatMap(unit => unit.nodes);
  assert.equal(all.length, 52);
  assert.equal(all.filter(node => node.lesson).length, 39);
  assert.equal(new Set(all.map(node => node.id)).size, all.length);
  assert.equal(first.challenge.id, "challenge:writing");
  assert.equal(all.at(-1).id, "final");
  assert.deepEqual(all.filter(node => node.lesson).map(node => node.id), course.chapters.flatMap(chapter => chapter.lessons.map(lesson => lesson.id)));
});

test("journey follows server eligibility, saved sessions and demonstrated assessment evidence", () => {
  const fresh = courseProgress(edition, false, [], 0);
  assert.equal(nodeState(hiragana, first, course, fresh).status, "current");
  assert.equal(nodeState(katakana, first, course, fresh).status, "locked");
  const active = courseProgress(edition, true, passing(["hiragana"]), 0, { id: "run", target: "katakana" });
  assert.equal(nodeState(katakana, first, course, active).status, "in-progress");
  assert.equal(nodeState(hiragana, first, course, active).status, "completed");
  const retry = courseProgress(edition, true, [...passing(["hiragana"]), { kind: "lesson", target: "katakana", result: { passed: false } }], 0);
  assert.equal(nodeState(katakana, first, course, retry).status, "reinforce");
  const assessed = courseProgress(edition, true, [{
    kind: "challenge", target: "challenge:writing",
    result: { passed: true, demonstrated: course.chapters[0].lessons.flatMap(lesson => lesson.objectives.map(goal => goal.id)) },
  }], 0);
  assert.equal(nodeState(voicing, first, course, assessed).status, "verified");
  for (const state of [fresh, active, assessed]) for (const unit of units) for (const node of [...unit.nodes, ...unit.challenge ? [unit.challenge] : []]) {
    assert.equal(nodeState(node, unit, course, state).eligible, !!permitted(edition, state, node.id), node.id);
  }
});

test("development records remain a bounded preview and existing pinned runs can still resume", () => {
  const draft = courseRoadmap(courseById(course.id, 5));
  const draftUnits = buildJourney(draft).flatMap(section => section.units);
  const all = draftUnits.flatMap(unit => unit.nodes);
  assert.equal(all.length, 126);
  assert.ok(draftUnits.every(unit => unit.nodes.length <= 8));
  const unit = draftUnits[0];
  const node = unit.nodes[0];
  const progress = { lessons: { [node.id]: "completed" }, chapters: [], next: node.id };
  assert.equal(nodeState(node, unit, draft, progress).status, "unpublished");
  assert.equal(nodeState(node, unit, draft, progress).done, false);
  assert.equal(nodeState(node, unit, draft, progress).eligible, false);
  assert.equal(nodeState(node, unit, draft, { ...progress, active: { target: node.id, id: "saved" } }).status, "in-progress");
});

test("the First Steps preview has 89 steps across 14 units with five placement checkpoints", () => {
  const preview = courseById("japanese-foundations-first-steps", undefined, true);
  const roadmap = courseRoadmap(preview);
  const [section, ...laterSections] = buildJourney(roadmap);
  assert.deepEqual(section.units.map(unit => unit.nodes.length), [6, 6, 6, 6, 6, 6, 6, 6, 6, 7, 7, 6, 9, 6]);
  assert.equal(laterSections.flatMap(item => item.units).length, 0);
  const fresh = courseProgress(preview, false, [], 0);
  const [unit1, unit2] = section.units;
  assert.equal(nodeState(unit1.nodes[0], unit1, roadmap, fresh).status, "current");
  assert.equal(nodeState(unit1.nodes[1], unit1, roadmap, fresh).eligible, false);
  assert.equal(nodeState(unit1.nodes.at(-1), unit1, roadmap, fresh).eligible, true);
  assert.equal(nodeState(unit2.nodes[0], unit2, roadmap, fresh).eligible, false);
  const placement = section.units.filter(unit => unit.chapter.placement);
  assert.deepEqual(placement.map(unit => unit.number), [6, 7, 12, 13, 14]);
  for (const unit of placement) {
    assert.equal(nodeState(unit.nodes.at(-1), unit, roadmap, fresh).eligible, true);
    assert.equal(nodeState(unit.nodes[0], unit, roadmap, fresh).eligible, false);
  }
  assert.equal(courseById(preview.id, 1).chapters.length, 2);
  assert(!roadmap.hasFinal);
});

test("a focused recommendation cannot unlock dependent lessons or replace a saved activity", () => {
  const preview = courseById("japanese-foundations-first-steps", undefined, true);
  const roadmap = courseRoadmap(preview);
  const [unit] = buildJourney(roadmap)[0].units;
  const [initial, next] = unit.nodes;
  const previous = { kind: "lesson", target: initial.id, result: { passed: false } };
  const progress = { ...courseProgress(preview, true, [previous], 0),
    recommendation: { reason: "reassessment", message: "Practise the objectives that still need evidence." } };
  assert.equal(nodeState(initial, unit, roadmap, progress).status, "reinforce");
  assert.deepEqual(nodeState(next, unit, roadmap, progress).requirements, [initial.title]);
  assert.equal(nodeState(next, unit, roadmap, progress).eligible, false);
  const saved = { ...progress, active: { id: "pinned-run", target: initial.id } };
  assert.equal(nodeState(initial, unit, roadmap, saved).status, "in-progress");
  assert.equal(nodeState(next, unit, roadmap, saved).eligible, false);
});
