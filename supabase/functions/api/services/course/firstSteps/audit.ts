import { firstSteps } from "./index.ts";
import { kana, words } from "./content.ts";

const { course, publication, validation, audioManifest } = firstSteps;
const nodes = course.chapters.map(chapter => ({
  title: chapter.title, id: chapter.id,
  nodes: [...chapter.lessons, chapter.milestone!].map((node, index) => {
    const prefix = ["u" + (chapter.id === "first-sounds" ? 1 : 2), index < 5 ? "n" + (index + 1) : "c"].join("");
    const items = firstSteps.content.assessments.filter(item => item.id.startsWith(prefix + "-"));
    return { id: node.id, title: node.title, minutes: node.minutes, claims: node.references, teaching: node.blocks.map(block => [block.kind, block.title]),
      authored: items.length, audioDependent: items.filter(item => item.media).length, previewAssessment: node.assessment.length };
  }),
}));
console.log(JSON.stringify({
  course: course.id, version: course.version, published: false, nodes,
  counts: { authored: publication.length, readyForPublication: publication.filter(entry => !entry.issues.length).length,
    waitingForReviewedAudio: validation.filter(entry => entry.issues.some(issue => issue.code === "missing_audio")).length },
  review: validation.flatMap(({ item, issues }) => issues.map(issue => ({ item: item.id, ...issue }))),
  kana, vocabulary: words, audio: audioManifest,
}, null, 2));
