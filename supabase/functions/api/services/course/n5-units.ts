import type { LessonKind, LessonBlock } from "../../../_shared/course.ts";
import type { LearningSubject } from "../../../_shared/learning.ts";
import type { Skill } from "../../../_shared/smart.ts";
import { authorLesson, contrast, example, explain, passage, select, write, type Chapter, type Drill } from "./model.ts";
import { dictation, listenChoice, listenMeaning, produce } from "./multimodal.ts";

export type Scene = [japanese: string, english: string, reading?: string];
type Prompt = [question: string, answer: string, ...variants: string[]] | [question: string, answer: string, distractors: string[]] | Drill;
type Unit = {
  id: string; title: string; goal: string; teach: string; examples: Scene[];
  recall: Prompt; apply: Prompt; repair: Prompt; check: Prompt; another: Prompt;
  kind?: LessonKind; skill?: Skill; concept?: string; minutes?: number; refs?: string[];
  contrast?: string; text?: Scene; speak?: Scene; practice?: Drill[];
};
const defaults: Record<LessonKind, [Skill, LearningSubject]> = {
  writing: ["reading", "Vocabulary"], grammar: ["formation", "Grammar"], vocabulary: ["production", "Vocabulary"],
  kanji: ["reading", "Kanji"], reading: ["comprehension", "Reading"], listening: ["contextual", "Reading"], application: ["construction", "Grammar"],
};

export function unitChapter(id: string, title: string, outcome: string, prerequisite: string, drafts: Unit[], checkpointTitle?: string): Chapter {
  const lessons = drafts.map((draft, index) => {
    const kind = draft.kind ?? "grammar";
    const [skill, subject] = defaults[kind];
    const blocks: LessonBlock[] = [explain("How to use it", draft.teach)];
    if (draft.contrast) blocks.push(contrast("Compare the two forms", draft.contrast));
    blocks.push(...draft.examples.map(([japanese, english, reading]) => example(japanese, english, reading)));
    if (draft.text) blocks.push(passage("Read in context", ...draft.text));
    if (draft.speak) {
      const [japanese, english, reading] = draft.speak;
      blocks.push({ kind: "speaking", title: "Listen and repeat", japanese, english, reading, audio: japanese });
    }
    const drill = (prompt: Prompt): Drill => {
      if (typeof prompt === "function") return prompt;
      const [question, answer, ...variants] = prompt;
      return Array.isArray(variants[0])
        ? select(question, answer, variants[0], draft.teach, draft.text?.[0])
        : write(question, answer, draft.teach, { variants: variants as string[], context: draft.text?.[0] });
    };
    return authorLesson("N5", { id: draft.id, title: draft.title, outcome: draft.goal, kind, skill: draft.skill ?? skill, subject,
      concept: draft.concept ?? "course:n5:" + draft.id, minutes: draft.minutes ?? 9,
      requires: [drafts[index - 1]?.id ?? prerequisite], references: draft.refs, requireApplication: true, blocks,
      recall: drill(draft.recall), apply: drill(draft.apply), repair: drill(draft.repair), check: drill(draft.check),
      alternate: drill(draft.another), practice: draft.practice,
    });
  });
  return { id, title, outcome, lessons, challenge: id !== "integrated", checkpointTitle };
}

export function order(prompt: string, tiles: string[], explanation: string, alternatives: string[][] = []): Drill {
  return (key, role, index) => {
    const options = tiles.filter((_, i) => i % 2 === 1).concat(tiles.filter((_, i) => i % 2 === 0));
    const mapOrder = (sequence: string[]) => {
      if (sequence.length !== options.length || new Set(sequence).size !== options.length || sequence.some(tile => !options.includes(tile))) {
        throw new Error("The sentence order must use each tile once.");
      }
      return sequence.map(tile => String(options.indexOf(tile)));
    };
    const activity = write(prompt, tiles.join(""), explanation)(key, role, index);
    return { ...activity, question: { ...activity.question, skill: "construction", input: "order",
      options: options.map((text, i) => ({ id: String(i), text })), instruction: "Tap the segments in sentence order." },
      policy: { format: "order", options, correct: mapOrder(tiles), alternatives: alternatives.map(mapOrder), explanation } };
  };
}

export function meaning(prompt: string, japanese: string, english: string[], explanation: string, context?: string): Drill {
  return write(prompt, japanese, explanation, { english, context, semanticSkill: "comprehension", instruction: "Answer in Japanese or English." });
}

export function say(prompt: string, japanese: string, variants: string[], english: string[], explanation: string, hints?: string[]): Drill {
  return produce(prompt, japanese, variants, english, explanation, hints);
}

export function hear(scene: Scene, prompt: string, answer: string, options: string[], explanation: string,
  kind: "listening" | "dialogue-listening" | "practical-listening" | "audio-recognition" = "listening"): Drill {
  return listenChoice(kind, { transcript: scene[0], meaning: scene[1] }, prompt, answer, options, explanation);
}

export function hearMeaning(scene: Scene, prompt: string, japanese: string, english: string[], explanation: string,
  kind: "listening" | "dialogue-listening" | "practical-listening" = "listening"): Drill {
  return listenMeaning(kind, { transcript: scene[0], meaning: scene[1] }, prompt, japanese, english, explanation);
}

export function transcribe(scene: Scene, prompt: string, variants: string[], explanation: string): Drill {
  return dictation({ transcript: scene[0], meaning: scene[1] }, prompt, scene[0], variants, explanation, [scene[1]]);
}
