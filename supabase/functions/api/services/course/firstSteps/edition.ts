import type { Objective } from "../../../../_shared/course.ts";
import type { JapaneseAudio } from "../../../../_shared/smart.ts";
import { assessmentAudioAllowed } from "../audioPolicy.ts";
import { publicationIssues, validateBank, validateInstruction } from "../contentValidation.ts";
import { compileAssessment, curriculumValidation, type EducationalContent } from "../courseEducation.ts";
import type { InstructionalActivity, LearningObjective } from "../education.ts";
import type { Chapter, Course, CourseQuestion, Lesson } from "../model.ts";
import { audioManifest, draftReview, pronunciation, words, type Authored, type FirstStepsLesson, type WordKey } from "./content.ts";
import { soundConcept, soundReadings, soundTokens } from "./sectionSounds.ts";

export const firstStepsId = "japanese-foundations-first-steps";
export const firstStepsVersion = 1;
export const listeningIntents = ["auditory_recognition", "listening_comprehension", "dictation"];
export type FirstStepsUnit = { id: string; title: string; outcome: string; nodes: FirstStepsLesson[]; placement?: boolean };
export type SectionAudio = { id: string; japanese: string; reading: string; concept: string; context: string; version: number; provider: string;
  source: string; durationMs: number | null; pronunciationReview: string; license: string | null; offline: boolean };

// Replace pending entries with versioned assets only after the manifest and reviews have been verified.
const clips: Readonly<Record<string, JapaneseAudio>> = {};
export const approvedClip = (id: string) => clips[id];
const listenApproved = (clip: JapaneseAudio) => clip.source !== "device" && clips[clip.id] === clip;
export function authorFirstSteps(units: FirstStepsUnit[], options: { version?: number; audio?: SectionAudio[];
  vocabulary?: ReadonlyMap<string, { concept: string }> } = {}) {
  const version = options.version ?? firstStepsVersion;
  const manifest: SectionAudio[] = [...audioManifest, ...(options.audio ?? []).filter(entry => !audioManifest.some(old => old.id === entry.id))];
  const audioIds = new Set(manifest.map(entry => entry.id));
  const wordConcept = (word: string) => words[word as WordKey]?.concept ?? options.vocabulary?.get(word)?.concept;
  const sources = new Map<string, EducationalContent["objectives"][number]>();
  const items: Authored[] = [];
  const instruction: InstructionalActivity[] = [];
  const plans = new Map<string, { items: Authored[]; before: Authored[]; core: string[] }>();
  const seenKana = new Set<string>();
  const seenWords = new Set<string>();
  const keys = new Map<string, string[]>();
  const flags: string[] = [];
  const chapters: Chapter[] = [];
  const course: Course = { id: firstStepsId, version, level: "N5", title: "Japanese Foundations",
    description: version > 1 ? "Read hiragana and katakana and take your first steps in everyday Japanese." : "Start reading Japanese with the first ten hiragana.", preview: true, playablePreview: true,
    chapters, final: [], completeEdition: false };

  for (const unit of units) {
    const lessons: Lesson[] = [];
    let milestone: Lesson | undefined;
    for (const [index, node] of unit.nodes.entries()) {
      const isMilestone = index === unit.nodes.length - 1;
      const previous = lessons.at(-1);
      const lexicalConcept = (word: string) => {
        const concept = wordConcept(word);
        if (!concept) throw new Error(node.id + " has no lexical entry for " + word);
        return concept;
      };
      const introductions = [...node.introduces.map(soundConcept), ...node.introducesWords.map(lexicalConcept)];
      const previousKana = new Set(seenKana);
      const previousWords = new Set(seenWords);
      node.introduces.forEach(glyph => seenKana.add(glyph));
      node.introducesWords.forEach(word => seenWords.add(word));
      keys.set(node.id, [...seenKana].filter(glyph => Array.from(glyph).length === 1));
      const prepare = (item: Authored, before = false): Authored => {
        const allowedGlyphs = before ? previousKana : seenKana;
        const allowedWords = before ? previousWords : seenWords;
        const authoredStimulus = item.id.startsWith("fs-") ? [
          item.prompt, item.context ?? "", item.media?.transcript ?? "",
          ...(item.mode === "choice" ? item.options.map(option => option.text) : item.mode === "text"
            ? [item.answer.text, ...item.alternatives.map(form => form.text)] : item.tiles),
        ].flatMap(soundTokens) : [];
        for (const glyph of new Set([...item.glyphs, ...authoredStimulus]))
          if (!allowedGlyphs.has(glyph)) flags.push(item.id + " uses unintroduced kana " + glyph);
        for (const word of item.teachingWords) if (!allowedWords.has(word)) flags.push(item.id + " uses unintroduced vocabulary " + word);
        if (item.media && (!item.media.assetId || !audioIds.has(item.media.assetId))) flags.push(item.id + " has an unknown audio ID");
        for (const line of item.media?.lines ?? [])
          if (line.assetId && !audioIds.has(line.assetId)) flags.push(item.id + " has an unknown dialogue line audio ID");
        const isMixed = (item.intent === "reading_decoding" && item.glyphs.length > 1) || ["semantic_recall", "semantic_recognition", "dictation"].includes(item.intent);
        const scope = (item.part ? item.part.toLowerCase().replace(/[^a-z0-9]+/g, "-") + ":" : "") + (isMilestone && isMixed ? item.intent : item.family);
        const id = node.id + ":" + scope;
        const prerequisites = [...new Set([...item.glyphs.filter(glyph => !node.introduces.includes(glyph)).map(soundConcept),
          ...item.teachingWords.filter(word => !node.introducesWords.includes(word)).map(lexicalConcept)])];
        const objective: LearningObjective = { id, curriculum: { course: firstStepsId, version, level: "N5", section: "first-steps", unit: unit.id, node: node.id },
          concepts: item.concepts, prerequisites, outcome: isMilestone && isMixed ? outcomeLabel(item.intent) : objectiveLabel(item, wordConcept), skill: item.skill,
          requiredEvidence: [item.intent], assessmentPolicy: item.mode === "text" ? "independent" : "recognition", remediation: [id] };
        if (!sources.has(id)) sources.set(id, { objective, subject: node.kind === "vocabulary" || item.teachingWords.length ? "Vocabulary" : "Reading" });
        else {
          const existing = sources.get(id)!.objective;
          existing.concepts = [...new Set([...existing.concepts, ...item.concepts])];
          existing.prerequisites = existing.prerequisites.filter(concept => prerequisites.includes(concept));
        }
        const clip = item.media?.assetId && approvedClip(item.media.assetId);
        const lines = item.media?.lines?.flatMap(line => {
          const audio = line.assetId && approvedClip(line.assetId);
          return audio ? [{ id: line.id, speakerId: line.speaker, speaker: line.speaker, audio }] : [];
        });
        const dialogue = lines?.length === item.media?.lines?.length && lines?.length;
        const known = item.mode === "text" && item.id.startsWith("fs-")
          ? { ...item, known: item.known.filter(response => !response.concept?.startsWith("course:kana:") ||
            [...allowedGlyphs].some(glyph => soundConcept(glyph) === response.concept)) } : item;
        return { ...known, objective: id, prerequisites,
          media: item.media && { ...item.media, exercise: clip && (!item.media.lines || dialogue) ? {
            kind: item.media.kind, audio: clip, rates: [0.75, 1], dialogue: dialogue ? {
              id: item.id, version: item.version, allowLinePlayback: true, lines: lines!,
            } : undefined,
          } : undefined },
          feedback: { ...item.feedback, remediation: [id] } };
      };
      const prepared = node.items.map(item => prepare(item));
      items.push(...prepared);
      // The two quick-retrieval occurrences point back to the exact questions from Node 1.
      const early = (node.before ?? []).map(item => ({ ...item, id: item.id + "-retrieval" })).map(item => prepare(item, true));
      const core = isMilestone ? prepared.map(item => item.id) : node.core.map(number => prepared[number - 1].id);
      plans.set(node.id, { items: prepared, before: early, core });
      const objectives: Objective[] = [...new Map([...prepared, ...early].map(item => {
        const goal = sources.get(item.objective)!.objective;
        return [goal.id, { id: goal.id, outcome: goal.outcome, skill: goal.skill, concept: item.concepts[0], critical: true, assessmentPart: item.part }];
      })).values()];
      const lesson: Lesson = { id: node.id, title: node.title, kind: node.kind, minutes: node.minutes, outcome: node.outcome,
        requires: previous ? [previous.id] : [], objectives, blocks: node.blocks, references: introductions, questions: [], assessment: [] };
      if (node.blocks.length) instruction.push({ id: node.id + ":instruction", version: 1, objective: objectives[0].id,
        introduces: introductions, prerequisites: [...new Set(prepared.flatMap(item => item.prerequisites))],
        blocks: node.blocks, followUp: core, publication: draftReview });
      if (isMilestone) milestone = lesson;
      else lessons.push(lesson);
    }
    chapters.push({ id: unit.id, title: unit.title, outcome: unit.outcome, lessons, milestone,
      checkpointTitle: milestone?.title, checkpointMinutes: milestone?.minutes, placement: unit.placement });
  }
  const content = { objectives: [...sources.values()], assessments: items, audio: listenApproved } satisfies EducationalContent;
  const baseContext = curriculumValidation(course, content);
  const context = version === firstStepsVersion ? baseContext : { ...baseContext,
    hasInstruction: (goal: LearningObjective) => baseContext.hasInstruction(goal) ||
      goal.concepts.every(concept => baseContext.introduced(goal, concept)),
  };
  const extraItems = [...plans.values()].flatMap(plan => plan.before);
  const validation = validateBank([...items, ...extraItems], context);
  const issueById = new Map(validation.map(entry => [entry.item.id, entry.issues]));
  for (const entry of validation) for (const issue of entry.issues) {
    if (issue.severity === "error" && issue.code !== "missing_audio") flags.push(entry.item.id + ": " + issue.code + " " + issue.detail);
  }
  for (const activity of instruction) for (const issue of validateInstruction(activity, context)) flags.push(activity.id + ": " + issue.code);
  if (flags.length) throw new Error("First Steps validation failed\n" + flags.join("\n"));

  function compile(node: Lesson, isMilestone: boolean) {
    const plan = plans.get(node.id)!;
    return [...plan.before.map(item => ({ item, beforeTeaching: true })), ...plan.items.map(item => ({ item, beforeTeaching: false }))]
      .flatMap(({ item, beforeTeaching }) => {
        const media = item.media;
        const reviewed = !!media?.exercise && assessmentAudioAllowed(media.exercise);
        if (isMilestone && media && !reviewed) return [];
        const candidate = compileAssessment(item, sources.get(item.objective)!, isMilestone ? "assessment" : item.mode === "text" ? "apply" : "recall");
        if (item.illustration) candidate.presentation = { kind: "illustration", scene: item.illustration };
        const question = candidate.question;
        if (media && !reviewed) {
          question.audioExercise = { kind: media.kind, audio: pronunciation(item.previewRequiresRecording ? "" : media.transcript), optional: true, rates: [0.75, 1],
            dialogue: media.lines && { id: item.id, version: item.version, allowLinePlayback: true,
              lines: media.lines.map(line => ({ id: line.id, speakerId: line.speaker, speaker: line.speaker, audio: pronunciation(line.transcript) })) } };
          question.previewAudio = true;
        }
        if (!isMilestone && item.mode === "text" && (item.answer.script === "hiragana" || item.answer.script === "katakana")) {
          question.assistedKana = item.answer.script;
          question.kanaKeys = keys.get(node.id)?.filter(glyph => item.answer.script === "hiragana" ? /^[ぁ-ゖ]$/u.test(glyph) : /^[ァ-ヶー]$/u.test(glyph));
        }
        return [{ ...candidate, previewPractice: true, reserve: !beforeTeaching && !plan.core.includes(item.id), beforeTeaching, assessmentPart: item.part }];
      });
  }
  for (const chapter of chapters) {
    for (const lesson of chapter.lessons) lesson.questions = compile(lesson, false);
    if (chapter.milestone) chapter.milestone.assessment = compile(chapter.milestone, true);
    for (const node of [...chapter.lessons, ...(chapter.milestone ? [chapter.milestone] : [])]) {
      if (Math.max(node.questions.length, node.assessment.length) > 256) throw new Error(node.id + " exceeds the course activity budget.");
    }
  }
  const publication = items.map(item => ({ item, issues: publicationIssues(item, context, issueById.get(item.id)) }));
  return { course, content, validation, instruction, publication, audioManifest: manifest };
}

function outcomeLabel(intent: Authored["intent"]) {
  switch (intent) {
    case "visual_recognition": return "Visual kana recognition";
    case "auditory_recognition": return "Listening recognition";
    case "reading_decoding": return "Reading sound sequences";
    case "kana_recall": return "Independent hiragana recall";
    case "semantic_recognition":
    case "semantic_recall": return "Vocabulary meaning";
    case "dictation": return "Japanese dictation";
    case "vocabulary_production": return "Japanese word production";
    default: return "Kana patterns";
  }
}
function objectiveLabel(item: Authored, wordConcept: (word: string) => string | undefined) {
  const label = outcomeLabel(item.intent);
  if (item.concepts.length !== 1) return label;
  const glyph = item.glyphs.find(glyph => soundConcept(glyph) === item.concepts[0]);
  if (glyph) return label + " · " + glyph + " (" + soundReadings.get(glyph) + ")";
  const word = item.teachingWords.find(word => wordConcept(word) === item.concepts[0]);
  return word ? label + " · " + word : label;
}

export function withNewChoiceOrder(candidate: CourseQuestion): CourseQuestion {
  if (!candidate.education || "legacy" in candidate.education || candidate.education.mode !== "choice") return candidate;
  const options = [...candidate.question.options ?? []];
  for (let index = options.length - 1; index > 0; index--) {
    const swap = Math.floor(Math.random() * (index + 1));
    [options[index], options[swap]] = [options[swap], options[index]];
  }
  if (candidate.policy.format !== "choice") return candidate;
  const correct = candidate.education.correct;
  return { ...candidate, question: { ...candidate.question, options }, policy: { ...candidate.policy, options: options.map(option => option.text),
    correct: String(options.findIndex(option => option.id === correct)) } };
}

