import { courseById } from "../catalog.ts";
import { firstSteps, firstStepsUnits, firstStepsVocabulary, sectionOne } from "./index.ts";
import { asKatakana, basics, combinations, extensions, modified, soundConcept } from "./sectionSounds.ts";

const { course, content, validation, publication, instruction, audioManifest } = sectionOne;
const byNode = new Map<string, typeof content.assessments>();
const nodeForObjective = new Map(content.objectives.map(({ objective }) => [objective.id, objective.curriculum.node]));
for (const item of content.assessments) {
  const node = nodeForObjective.get(item.objective)!;
  byNode.set(node, [...byNode.get(node) ?? [], item]);
}
const counts = (items: string[]) => Object.fromEntries([...new Set(items)].sort().map(value => [value, items.filter(item => item === value).length]));
const families = ["A · Reading", "B · Character recognition", "C · Audio recognition", "D · Typed recall", "E · Vocabulary recognition",
  "F · Vocabulary recall", "G · Vocabulary listening", "H · Dictation", "I · Contrast and timing", "J · Contextual application"];
let number = 0;
const units = course.chapters.map((chapter, index) => ({
  unit: index + 1, id: chapter.id, title: chapter.title, placement: chapter.placement ?? false,
  nodes: [...chapter.lessons, chapter.milestone!].map((node, position) => {
    const source = firstStepsUnits[index].nodes[position];
    const items = byNode.get(node.id)!;
    const listening = items.filter(item => item.media);
    const milestone = node === chapter.milestone;
    return {
      number: ++number, id: node.id, target: milestone ? "checkpoint:" + chapter.id : node.id, title: node.title, kind: milestone ? "checkpoint" : node.kind,
      introducesKana: source.introduces, introducesVocabulary: source.introducesWords,
      teaching: node.blocks.map(block => ({ kind: block.kind, title: block.title })),
      items: items.length, intents: counts(items.map(item => item.intent)), audioDependent: listening.length,
      previewChoiceAndText: (milestone ? node.assessment : node.questions).filter(item => !item.question.previewAudio).length,
      unverifiedListeningObjectives: [...new Set(listening.map(item => item.objective))].length,
      objectiveCount: node.objectives.length, templateIds: items.map(item => item.id),
      illustrations: items.filter(item => item.illustration).map(item => ({ item: item.id, scene: item.illustration })),
      parts: milestone ? [...new Set(items.map(item => item.part ?? "Unit coverage"))].map(part => {
        const group = items.filter(item => (item.part ?? "Unit coverage") === part);
        return { part, written: group.filter(item => !item.media).length, listeningPending: group.filter(item => item.media).length };
      }) : undefined,
    };
  }),
}));
const glyphList = (glyphs: string[]) => glyphs.map(glyph => {
  const concept = soundConcept(glyph);
  const items = content.assessments.filter(item => item.concepts.includes(concept));
  return { glyph, concept, introducedAt: units.flatMap(unit => unit.nodes).find(node => node.introducesKana.includes(glyph))?.number,
    intents: counts(items.map(item => item.intent)), checkpoint: items.filter(item => nodeForObjective.get(item.objective)?.endsWith("checkpoint")).length };
});
const published = courseById("japanese-foundations")!;

console.log(JSON.stringify({
  course: { id: course.id, version: course.version, flag: "YAMAJI_N5_FIRST_STEPS_PREVIEW", title: "First Steps · はじめの一歩", published: false },
  counts: {
    units: units.length, nodes: number, authored: publication.length, inheritedPhase5: firstSteps.content.assessments.length,
    added: publication.length - firstSteps.content.assessments.length, objectives: content.objectives.length, instructionalActivities: instruction.length,
    teachingBlocks: units.flatMap(unit => unit.nodes).reduce((sum, node) => sum + node.teaching.length, 0),
    vocabulary: firstStepsVocabulary.size, audioAssets: audioManifest.length, approvedAudio: audioManifest.filter(asset => asset.pronunciationReview === "approved").length,
    awaitingReviewedAudio: validation.filter(row => row.issues.some(issue => issue.code === "missing_audio")).length,
    readyForPublication: publication.filter(row => !row.issues.length).length,
    production: { version: published.version, lessons: published.chapters.reduce((sum, chapter) => sum + chapter.lessons.length, 0),
      checkpoints: published.chapters.length, final: Number(published.completeEdition), newNodes: 0 },
  },
  questionFamilies: Object.fromEntries([
    ...families.map((family, index) => [family, content.assessments.filter(item => item.family.startsWith("first-steps." + "abcdefghij"[index] + ".")).length]),
    ["Inherited Phase 5 family structure", firstSteps.content.assessments.length],
  ]),
  intents: counts(content.assessments.map(item => item.intent)),
  units,
  kanaCoverage: {
    basicHiragana: glyphList(basics), basicKatakana: glyphList(basics.map(asKatakana)),
    modifiedHiragana: glyphList(modified), modifiedKatakana: glyphList(modified.map(asKatakana)),
    contractedHiragana: glyphList(combinations.flat()), contractedKatakana: glyphList(combinations.flat().map(asKatakana)),
    extendedKatakana: glyphList(extensions), timingAndSmallKana: glyphList(Array.from("っッーゃゅょャュョ")),
  },
  vocabulary: [...firstStepsVocabulary.values()].map(term => {
    const items = content.assessments.filter(item => item.concepts.includes(term.concept));
    const assets = audioManifest.filter(asset => asset.concept === term.concept);
    return { ...term, introducedAt: units.flatMap(unit => unit.nodes).find(node => node.introducesVocabulary.includes(term.display))?.number,
      assessment: counts(items.map(item => item.intent)), assets: assets.map(asset => asset.id), linguisticReview: "pending", pedagogicalReview: "pending" };
  }),
  audio: audioManifest.map(asset => ({
    ...asset, transcript: asset.japanese,
    objectives: [...new Set(content.assessments.filter(item => item.media?.assetId === asset.id ||
      item.media?.lines?.some(line => line.assetId === asset.id)).map(item => item.objective))],
  })),
  reviews: { independentLinguistic: "pending", pedagogical: "pending", pronunciation: "pending", productionDecision: "pending",
    validatorFindings: counts(validation.flatMap(entry => entry.issues.map(issue => issue.code))),
    affectedItems: validation.filter(entry => entry.issues.length > 0).map(entry => ({ id: entry.item.id, issues: entry.issues.map(issue => issue.code) })),
  },
}, null, 2));
