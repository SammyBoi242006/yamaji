import type { KanaInputMode, SmartAssignment } from "../../supabase/functions/_shared/smart";

export function answerHintFor(question: SmartAssignment["question"], mode: KanaInputMode) {
  const { instruction, assistedKana, skill } = question;
  if (mode === "kana-keys") return "Answer in Japanese · Select kana";
  if (mode !== "native") return "Type romaji to enter Japanese";
  if (/type the number/i.test(instruction)) return "Enter a number";
  if (/Latin letters/i.test(instruction)) return "Answer in romaji · Latin letters";
  if (/in English|English meaning/i.test(instruction)) return "Answer in English";
  if (/kanji or hiragana/i.test(instruction)) return "Answer in Japanese · Kanji or hiragana";
  if (/hiragana/i.test(instruction)) return "Answer in Japanese · Hiragana";
  if (/katakana/i.test(instruction)) return "Answer in Japanese · Katakana";
  if (question.responseStyle === "japanese-sentence" || assistedKana || question.kanaKeys ||
      question.audioExercise?.kind === "dictation" || skill === "dictation" || /Japanese|kana|kanji/i.test(instruction)) {
    return "Answer in Japanese";
  }
  if (/English/i.test(instruction) || skill === "meaning" || skill === "listeningComprehension") return "Answer in English";
  return "Answer in Japanese";
}
