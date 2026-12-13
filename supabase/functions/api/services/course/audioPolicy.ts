import type { AudioExercise, JapaneseAudio } from "../../../_shared/smart.ts";

export function reviewedAudio(audio: JapaneseAudio) {
  if (audio.source === "device" || audio.reviewed !== true || typeof audio.license !== "string" || !audio.license.trim()) return false;
  if (audio.source === "bundled") return typeof audio.asset === "string" && /^[\w.-]+$/u.test(audio.asset);
  return (audio.source === "recorded" || audio.source === "generated") && typeof audio.uri === "string" && /^https:\/\//i.test(audio.uri);
}

export function assessmentAudioAllowed(exercise?: AudioExercise) {
  return !exercise || reviewedAudio(exercise.audio) && (!exercise.dialogue || exercise.dialogue.lines.every(line => reviewedAudio(line.audio)));
}

function publicAudio(audio: JapaneseAudio): JapaneseAudio {
  if (audio.source === "device") return { source: audio.source, script: audio.script, language: audio.language };
  const metadata = { id: audio.id, version: audio.version, reviewed: audio.reviewed, license: audio.license, language: audio.language,
    bytes: audio.bytes, md5: audio.md5, duration: audio.duration };
  return audio.source === "bundled" ? { source: "bundled", asset: audio.asset, ...metadata }
    : { source: audio.source, uri: audio.uri, offline: audio.offline, ...metadata };
}

export function publicListeningAudio(exercise: AudioExercise, assessment: boolean): AudioExercise {
  const dialogue = exercise.dialogue;
  return { kind: exercise.kind, audio: publicAudio(exercise.audio), optional: exercise.optional, rates: exercise.rates,
    maxPlays: exercise.maxPlays, dictationLevel: exercise.dictationLevel,
    dialogue: dialogue ? {
      id: dialogue.id, version: dialogue.version, title: dialogue.title, allowLinePlayback: !assessment && dialogue.allowLinePlayback,
      lines: dialogue.lines.map(line => ({ id: line.id, speakerId: line.speakerId, speaker: line.speaker, audio: publicAudio(line.audio) })),
    } : undefined };
}
