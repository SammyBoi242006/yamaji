import type { AudioExercise, JapaneseAudio, Skill, SmartFeedback } from "../../../_shared/smart.ts";
import { select, write, type Drill } from "./model.ts";

type Cue = { transcript: string; meaning: string; speechText?: string; audio?: JapaneseAudio; concept?: string;
  dialogue?: AudioExercise["dialogue"]; lines?: NonNullable<SmartFeedback["audio"]>["lines"]; level?: AudioExercise["dictationLevel"];
  rates?: AudioExercise["rates"]; maxPlays?: number };

function withAudio(kind: AudioExercise["kind"], skill: Skill, cue: Cue, drill: Drill): Drill {
  const audio = cue.audio ?? { source: "device", script: cue.speechText ?? cue.transcript };
  if (kind === "sound-discrimination" && audio.source === "device") throw new Error("Sound discrimination needs reviewed audio.");
  return (key, role, index) => {
    if (role === "assessment" && (audio.source === "device" || cue.dialogue?.lines.some(line => line.audio.source === "device")))
      throw new Error("Assessment audio needs a reviewed asset.");
    const activity = drill({ ...key, objective: { ...key.objective, skill } }, role, index);
    return { ...activity, hints: [`${cue.transcript} — ${cue.meaning}`], audioNote: { transcript: cue.transcript, meaning: cue.meaning, lines: cue.lines }, question: {
      ...activity.question, concept: cue.concept ?? activity.question.concept, skill,
      audioExercise: { kind, audio, optional: role !== "assessment", dialogue: cue.dialogue,
        rates: cue.rates, maxPlays: cue.maxPlays, dictationLevel: kind === "dictation" ? cue.level : undefined },
      instruction: kind === "dictation" ? "Play the audio, then type what you hear in Japanese." : activity.question.instruction,
      responseStyle: kind === "dictation" && activity.policy.format === "text" ? "japanese-sentence" : undefined,
    } };
  };
}

export function listenChoice(kind: Exclude<AudioExercise["kind"], "dictation">, cue: Cue, prompt: string, answer: string, other: string[], explanation: string): Drill {
  const skill = kind === "audio-recognition" || kind === "word-recognition" || kind === "sound-discrimination" ? "auditoryRecognition" : "listeningComprehension";
  return withAudio(kind, skill, cue, select(prompt, answer, other, explanation));
}

export function listenMeaning(kind: "audio-meaning" | "listening" | "dialogue-listening" | "practical-listening", cue: Cue, prompt: string,
  answer: string, english: string[], explanation: string, variants: string[] = []): Drill {
  return withAudio(kind, "listeningComprehension", cue, write(prompt, answer, explanation, {
    variants, english, semanticSkill: "listeningComprehension", instruction: "Play the audio. Answer in Japanese or English.",
  }));
}

export function dictation(cue: Cue, prompt: string, answer: string, variants: string[], explanation: string, meaningOnly: string[] = []): Drill {
  return withAudio("dictation", "dictation", cue, (key, role, index) => {
    const activity = write(prompt, answer, explanation, { variants })(key, role, index);
    if (activity.policy.format !== "text") throw new Error("Expected a typed dictation answer.");
    return { ...activity, policy: { ...activity.policy, ignoreSentencePunctuation: true, meaningOnly } };
  });
}

export function produce(prompt: string, answer: string, variants: string[], meaningOnly: string[], explanation: string, hints: string[] = []): Drill {
  return (key, role, index) => {
    const activity = write(prompt, answer, explanation, { variants, hints, instruction: "Write your answer in Japanese." })(key, role, index);
    if (activity.policy.format !== "text") throw new Error("Expected a typed Japanese answer.");
    return { ...activity, question: { ...activity.question, responseStyle: "japanese-sentence" }, policy: { ...activity.policy, ignoreSentencePunctuation: true, meaningOnly } };
  };
}
