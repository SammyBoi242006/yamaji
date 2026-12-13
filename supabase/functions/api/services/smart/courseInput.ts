import { toHiragana, toKatakana } from "npm:wanakana@5.3.1";
import { allowsRomaji, completeKana, convertRomaji } from "../../../_shared/kanaInput.ts";
import type { KanaInputMode, SmartAnswer, SmartQuestion } from "../../../_shared/smart.ts";
import type { Evaluation } from "./evaluation.ts";

export function resolveCourseResponse(question: SmartQuestion, answer: SmartAnswer | null, mode: KanaInputMode) {
  if (mode === "native") return { answer, assisted: false };
  if (mode === "kana-keys") {
    if (typeof answer === "string" && answer && question.kanaKeys && Array.from(answer).every(glyph => question.kanaKeys!.includes(glyph)))
      return { answer, assisted: true };
    return;
  }
  if (question.input !== "text" || typeof answer !== "string" || !allowsRomaji(question.assistedKana, mode)) return;
  const kana = convertRomaji(answer, mode === "romaji-katakana" ? toKatakana : toHiragana, true);
  if (completeKana(kana)) return { answer: kana, assisted: true };
}

export function noteCourseAssistance(evaluation: Evaluation, question: SmartQuestion, mode: KanaInputMode, playbackCount?: number) {
  const feedback = evaluation.feedback;
  if (question.input === "text") feedback.inputMode = mode;
  if (feedback.educational) feedback.educational.inputMode = mode;
  if (feedback.audio && playbackCount !== undefined) feedback.audio.playbackCount = playbackCount;
  if (mode !== "native") {
    evaluation.evidence = [];
    evaluation.confusion = undefined;
    feedback.notAssessed = [...new Set([...feedback.notAssessed, question.skill])];
    feedback.demonstrated = [];
    feedback.reinforce = [];
    if (feedback.educational) {
      feedback.educational.evidenceEligibility = feedback.status === "correct" || feedback.status === "incorrect" ? "assisted" : "none";
      feedback.educational.objectiveDemonstrated = false;
      feedback.educational.missingSkills = [...new Set([...feedback.educational.missingSkills, question.skill])];
      feedback.educational.possibleMistakes = [];
      feedback.educational.confusedWith = undefined;
    }
  }
}
