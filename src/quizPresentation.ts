import type { LearningQuestion } from "../supabase/functions/_shared/learning";

export function secondsUntil(deadline: number, now: number) {
  return Math.max(0, Math.ceil((deadline - now) / 1000));
}

export function formatClock(seconds: number) {
  return Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
}

// Only pull out text that was visible in the original question.
export function presentPrompt({ type, prompt, term }: Pick<LearningQuestion, "type" | "prompt" | "term">) {
  if (type === "vocabulary") {
    const word = prompt.match(/^What does (.+) mean[?]$/)?.[1];
    if (word) return { display: word, instruction: "What does this mean?" };
  }
  if (term && prompt.includes(term)) {
    if (type === "kanjiMeaning") return { display: term, instruction: "What does this mean?" };
    if (type === "kanjiReading") return { display: term, instruction: prompt.replace(" of " + term, "") };
    if (type === "radical") return { display: term, instruction: "Which is the primary radical?" };
  }
  return { instruction: prompt };
}
