import type { AudioExercise, JapaneseAudio } from "../../../_shared/smart.ts";

export function reviewedAudio(audio: JapaneseAudio) {
  return audio.source !== "device" && audio.reviewed && !!audio.license.trim() && (
    audio.source === "bundled" ? /^[\w.-]+$/u.test(audio.asset) : /^https:\/\//i.test(audio.uri)
  );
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
