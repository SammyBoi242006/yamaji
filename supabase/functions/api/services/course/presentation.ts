import type { LessonBlock } from "../../../_shared/course.ts";
import type { CourseQuestion } from "./model.ts";
import type { SmartFeedback } from "../../../_shared/smart.ts";

const irregular: Record<string, string> = { し: "shi", ち: "chi", つ: "tsu", ふ: "fu", を: "o", シ: "shi", チ: "chi", ツ: "tsu", フ: "fu", ヲ: "o" };

export function presentTeachingBlock(target: string, block: LessonBlock): LessonBlock {
  if (block.kind === "table" && (target === "hiragana" || target === "katakana") && block.headers[0] === "Row") {
    const characters = block.rows.flatMap(([row, ...glyphs]) => glyphs.flatMap((glyph, index) => glyph === "—" ? [] : [{
      glyph, reading: irregular[glyph] ?? (row === "∅" ? "" : row) + block.headers[index + 1],
      note: glyph === "あ" ? "Say a with an open mouth. Keep the vowel steady for one beat." : undefined,
    }]));
    characters.push({ glyph: target === "hiragana" ? "ん" : "ン", reading: "n", note: "Give this nasal sound one timing beat." });
    return { kind: "kana", title: block.title, characters, focus: "Listen and say each kana in one even beat.",
      examples: target === "hiragana" ? [{ glyph: "あ", word: "あい", meaning: "Love. Read あ (a), then い (i)." }] : undefined };
  }
  if (target === "polite-present" && block.kind === "explanation") {
    return { kind: "conjugation", title: "Build the polite form", explanation: block.text, forms: [
      { before: "食べる", after: [{ text: "食べ" }, { text: "ます", target: true }], label: "Drop る and add ます" },
      { before: "飲む", after: [{ text: "飲み", reading: "のみ" }, { text: "ます", target: true }], label: "Use the stem 飲み" },
      { before: "飲む", after: [{ text: "飲み" }, { text: "ません", target: true }], label: "Use ません for polite negation" },
    ] };
  }
  if (target === "object-place" && block.kind === "example" && block.japanese === "学校で日本語を勉強します。") {
    return { kind: "grammar", title: "Mark what the action affects",
      explanation: "Place を after the direct object. Use で after a place when the action happens there.",
      pattern: "Place + で + object + を + verb",
      example: { segments: [
        { text: "学校", reading: "がっこう", note: "School, where the action happens" }, { text: "で", note: "Action location" },
        { text: "日本語", reading: "にほんご", note: "Japanese, what you study" }, { text: "を", target: true, note: "Direct-object marker" },
        { text: "勉強します。", note: "Study, in the polite form" },
      ], translation: block.english, audio: block.audio },
      contrast: { segments: [{ text: "学校" }, { text: "に", target: true }, { text: "行きます。" }], translation: "I go to school. Here に marks the destination." } };
  }
  return block;
}

export function practiceProgress(bank: CourseQuestion[], answered: CourseQuestion[], current: CourseQuestion) {
  const core = (item: CourseQuestion) => !item.courseReview && (item.previewPractice ? !item.reserve : item.role !== "repair" && !item.question.audioExercise?.optional);
  const planned = new Set(bank.filter(core).map(item => item.question.template));
  const completed = new Set(answered.map(item => item.question.template).filter(key => planned.has(key))).size;
  return { completed, total: planned.size, reinforcement: !core(current) };
}

export function nextTeachingAudio(block?: LessonBlock) {
  if (!block) return;
  const audio = "audio" in block ? block.audio : undefined;
  if (audio && typeof audio !== "string" && (audio.source === "recorded" || audio.source === "generated") && audio.reviewed && audio.offline)
    return audio;
}

export function presentLessonFeedback(candidate: CourseQuestion, feedback?: SmartFeedback) {
  if (!feedback?.expected || candidate.presentation?.kind !== "matching" || candidate.policy.format !== "order") return feedback;
  const cues = candidate.presentation.cues;
  const options = candidate.question.options ?? [];
  const expected = candidate.policy.correct.map((id, index) => cues[index] + " → " + (options.find(item => item.id === id)?.text ?? "")).join("\n");
  return { ...feedback, expected };
}
