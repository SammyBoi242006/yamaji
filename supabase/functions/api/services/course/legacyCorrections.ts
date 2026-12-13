import type { CourseQuestion } from "./model.ts";

// Applied at new-run selection. Stored versions and their existing evaluations remain readable.
export const legacyCorrections = [
  { id: "course:small-kana:core:apply:1", from: 1, to: 2, reason: "The prompt explicitly requires hiragana. The old reading policy folded katakana.",
    fields: ["policy.answerScript"], answerScript: "hiragana" },
  { id: "course:object-place:core:recall:0", from: 1, to: 2, reason: "Remove the stray space inside 新聞 in the explanation.",
    fields: ["policy.explanation"], explanation: "新聞 is what you read, so use を." },
] as const;

export function correctLegacy(item: CourseQuestion): CourseQuestion {
  if (item.education || item.policy.format !== "text") return item;
  const correction = legacyCorrections.find(entry => entry.id === item.question.template && entry.from === item.question.version);
  if (!correction) return item;
  const policy = "answerScript" in correction ? { ...item.policy, answerScript: correction.answerScript } : { ...item.policy, explanation: correction.explanation };
  return { ...item, policy, question: { ...item.question, version: correction.to } };
}
