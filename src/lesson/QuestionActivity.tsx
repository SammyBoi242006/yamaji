import React from "react";
import { View } from "react-native";
import Headphones from "lucide-react-native/icons/headphones";
import type { ContextIllustration, CourseRun, QuestionPresentation } from "../../supabase/functions/_shared/course";
import type { AudioExercise, KanaInputMode, PlaybackRate, SmartAnswer, SmartAssignment } from "../../supabase/functions/_shared/smart";
import { audioExerciseLabel, CourseAudio } from "../CourseAudio";
import { DialoguePlaybackPanel } from "../DialoguePlaybackPanel";
import { playableAudio } from "../audioPlayback";
import { T } from "../ui";
import { inputModel } from "./AnswerArea";
import { ActivityInstruction, JapaneseText, LessonPanel, useLessonColors } from "./LessonUI";

const blanks = /[_＿]{2,}|□+/u;
const japanese = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u;
const illustrations: Record<ContextIllustration, { symbol: string; label: string }> = {
  flower: { symbol: "🌷", label: "A flower with a stem and leaves" },
  mountain: { symbol: "⛰️", label: "A mountain" },
  peach: { symbol: "🍑", label: "A peach" },
  ear: { symbol: "👂", label: "An ear" },
  river: { symbol: "🏞️", label: "A river flowing between two banks" },
  coat: { symbol: "🧥", label: "A coat" },
};

export function canPlayExercise(audio?: AudioExercise) {
  if (!audio) return false;
  const lines = audio.dialogue?.lines;
  return playableAudio(audio.audio) || !!lines?.length && lines.every(line => playableAudio(line.audio));
}

export function questionPresentation(run: CourseRun) {
  return run.kind === "lesson" ? run.questionPresentation : undefined;
}

function InlineBlank({ prompt }: { prompt: string }) {
  const c = useLessonColors();
  const parts = prompt.split(/([_＿]{2,}|□+)/u);
  return <View accessible accessibilityLabel={prompt.replace(/[_＿]{2,}|□+/gu, " blank ")}>
    <T size={22} bold style={{ lineHeight: 35 }}>
      {parts.map((part, i) => blanks.test(part) ? <T key={i} size={22} bold color={c.positive} style={{ backgroundColor: c.interactive }}>［　］</T> : part)}
    </T>
  </View>;
}

function QuestionPrompt({ current, presentation, lessonKind, formal, assessmentPart, rate, enabled, onPlayed, playbackCount }: {
  current: SmartAssignment; presentation?: QuestionPresentation; lessonKind?: CourseRun["lessonKind"]; formal: boolean; assessmentPart?: string;
  rate: PlaybackRate; enabled: boolean; onPlayed: (rate: PlaybackRate) => void;
  playbackCount: number;
}) {
  const question = current.question;
  const audio = question.audioExercise;
  const available = canPlayExercise(audio);
  const c = useLessonColors();
  const structured = presentation && "context" in presentation ? presentation.context : undefined;
  const isBlank = presentation?.kind === "blank" || blanks.test(question.prompt);
  const isReading = presentation?.kind === "reading" || !!question.context && (question.subject === "Reading" || lessonKind === "reading");
  const isConversation = presentation?.kind === "conversation";
  const isKana = question.input === "choice" && question.options?.every(option => /^[\u3041-\u3096\u30a1-\u30fa]$/u.test(option.text));
  const stagedPrompt = !isBlank && question.responseStyle === "japanese-sentence" && !audio;
  const label = formal ? assessmentPart ?? "Assessment" : current.corrective ? "Reinforce · Try another example" : audio ? "Listen · " + audioExerciseLabel(audio)
    : isReading ? "Read · Comprehension" : isConversation ? "Practise · Conversation" : isBlank ? "Practise · Fill in the blank"
    : presentation?.kind === "correction" ? "Practise · Correct the sentence" : presentation?.kind === "matching" ? "Practise · Match the pairs"
    : isKana ? "Practise · Kana recognition" : question.input === "order" ? "Practise · Sentence construction"
    : question.input === "text" ? "Recall · " + (question.responseStyle === "japanese-sentence" ? "Japanese typing" : "Typed response") : "Practise · Recognition";
  return <>
    <ActivityInstruction label={label} title={isBlank ? "Complete the sentence" : stagedPrompt ? "Write this in Japanese" : audio?.dialogue?.title ?? question.prompt}
      instruction={!stagedPrompt && !audio ? question.instruction : undefined} />
    {isBlank && <LessonPanel><InlineBlank prompt={question.prompt} /></LessonPanel>}
    {presentation?.kind === "illustration" && <LessonPanel style={{ alignItems: "center", paddingVertical: 22 }}>
      <View accessible accessibilityRole="image" accessibilityLabel={illustrations[presentation.scene].label}>
        <T size={68}>{illustrations[presentation.scene].symbol}</T>
      </View>
    </LessonPanel>}
    {stagedPrompt && <LessonPanel><T size={24} bold style={{ lineHeight: 33 }}>{question.prompt}</T>
      {!!question.instruction && <T color={c.muted}>{question.instruction}</T>}
    </LessonPanel>}
    {(structured || question.context) && !audio && <LessonPanel>
      {(isReading || isConversation) && <T size={13} bold color={c.muted}>{isConversation ? presentation.speaker : "Passage"}</T>}
      <JapaneseText content={structured ?? question.context ?? ""} size={isReading ? 22 : 25} />
      {!formal && !!question.support && <T size={14} color={c.muted}>{question.support}</T>}
    </LessonPanel>}
    {audio && available && audio.dialogue && <>
      <DialoguePlaybackPanel dialogue={audio.dialogue} whole={audio.audio} rate={rate} enabled={enabled} interactive={!formal}
        onPlayed={onPlayed} rates={audio.rates} maxPlays={audio.maxPlays} plays={playbackCount} />
      {!!audio.dialogue.title && <T size={19} bold>{question.prompt}</T>}
      <T color={c.muted}>{question.instruction}</T>
      {question.previewAudio && <T size={13} color={c.muted}>Device pronunciation · practice only</T>}
    </>}
    {audio && (!audio.dialogue || !available) && <LessonPanel style={{ alignItems: "center", paddingVertical: 17 }}>
      {!available && <><Headphones color={c.positive} size={26} /><T size={14} color={c.muted}>Audio is unavailable</T></>}
      {available && <CourseAudio audio={audio.audio} enabled={enabled} initialRate={rate} centered immersive
        label="Play audio" onPlayed={onPlayed} rates={audio.rates} maxPlays={audio.maxPlays} plays={playbackCount} />}
      {question.previewAudio && <T size={13} color={c.muted}>{audio.audio.source === "device" && !audio.audio.script ? "Reviewed recording pending" : "Device pronunciation · practice only"}</T>}
      <T size={14} color={c.muted} style={{ textAlign: "center" }}>{available ? question.instruction
        : current.hintAvailable || current.hints.length ? "Use the transcript for assisted practice or skip this question." : "You can skip this question."}</T>
    </LessonPanel>}
  </>;
}

export function QuestionActivity({ run, answer, change, blocked, playbackEnabled, feedback, rate, heard, onTextFocus, inputMode, chooseInput, playbackCount }: {
  run: CourseRun; answer: SmartAnswer; change: (answer: SmartAnswer) => void; blocked: boolean;
  feedback: boolean; rate: PlaybackRate; heard: (rate: PlaybackRate) => void;
  onTextFocus: (focused: boolean) => void;
  inputMode: KanaInputMode; chooseInput: (mode: KanaInputMode) => void; playbackCount: number;
  playbackEnabled: boolean;
}) {
  const activity = run.activity!;
  const presentation = questionPresentation(run);
  const input = inputModel(activity.question, presentation);
  const q = activity.question;
  const needsJapanese = q.responseStyle === "japanese-sentence" || !!q.audioExercise && q.audioExercise.kind === "dictation" ||
    (q.input === "text" && !/English|Latin letters|type the number/i.test(q.instruction) && (japanese.test(q.prompt) || /Japanese|kana/i.test(q.instruction)));
  if (!input) return <ActivityInstruction label="Lesson activity" title="This response format is unavailable"
    instruction="You can skip this question to continue the lesson." />;
  const AnswerArea = input.View;
  return <>
    <QuestionPrompt current={activity} presentation={presentation} lessonKind={run.lessonKind} assessmentPart={run.assessmentPart}
      formal={run.kind !== "lesson"} rate={rate} enabled={playbackEnabled && (!feedback || run.kind === "lesson")}
      onPlayed={feedback ? () => {} : heard} playbackCount={playbackCount} />
    {!feedback && <AnswerArea question={q} presentation={presentation} japanese={needsJapanese} answer={answer} change={change}
      disabled={blocked} onTextFocus={onTextFocus} inputMode={inputMode} chooseInput={run.kind === "lesson" ? chooseInput : undefined} />}
  </>;
}
