import React, { useEffect, useRef, useState } from "react";
import { BackHandler, Keyboard, KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from "react-native";
import Lightbulb from "lucide-react-native/icons/lightbulb";
import type { KanaInputMode, PlaybackRate } from "../supabase/functions/_shared/smart";
import { optionalMediaKind } from "../supabase/functions/_shared/course";
import { T, row } from "./ui";
import { JourneySheet } from "./journey/JourneySheet";
import { formatResponse, inputModel } from "./lesson/AnswerArea";
import { FeedbackPanel, LessonSummary } from "./lesson/LessonFeedback";
import { ActivityInstruction, LessonAction, LessonEntrance, LessonHeader, LessonPanel, useLessonColors } from "./lesson/LessonUI";
import { canPlayExercise, QuestionActivity, questionPresentation } from "./lesson/QuestionActivity";
import { readyKana } from "./lesson/japaneseInput";
import { CourseMediaPreferences } from "./audio/preferences";
import { preloadCourseAudio } from "./audioPlayback";
import { CourseAudio } from "./CourseAudio";
import { TeachingActivity } from "./lesson/TeachingActivity";
import { useCourseRun } from "./lesson/useCourseRun";
import { LoadingScene } from "./LoadingScene";
import { LoadingSpinner } from "./LoadingSpinner";
import { useReducedMotion } from "./theme/useReducedMotion";

export function CourseActivity({ course, target, resume, timed, learner, token, readings, speed, autoplay = false,
  preferredInput = "native", download = true, speaking = true, done, recordLesson }: {
  course: string; target: string; resume?: string; timed?: boolean; learner: string; token: string;
  readings: boolean; speed: number; autoplay?: boolean; done: () => void;
  preferredInput?: KanaInputMode; download?: boolean; speaking?: boolean;
  recordLesson: (learner: string, run: string, time: number) => void;
}) {
  const c = useLessonColors();
  const reduced = useReducedMotion();
  const [sheet, show] = useState<"exit" | "hint">();
  const [speakingIndex, setSpeakingIndex] = useState<number>();
  const scroller = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const typing = useRef(false);
  const session = useCourseRun({ course, target, resume, timed, learner, token, preferredInput });
  const { run, current, answer, feedback, operation, state, error, offline, queued, seconds, update, sync } = session;
  const initialRate: PlaybackRate = speed === 0 ? 0.5 : speed === 1 ? 0.75 : 1;
  const optional = optionalMediaKind(run?.document);
  const exercise = current?.question.audioExercise;
  const presentation = run && questionPresentation(run);
  const input = current && inputModel(current.question, presentation);
  const answerReady = !!current && !!input?.ready(current.question, answer) &&
    (typeof answer !== "string" || readyKana(answer, session.inputMode)) &&
    (!exercise || canPlayExercise(exercise) && session.playbackRate !== undefined || !!current.hints.length && !!exercise.optional);
  const hintAvailable = !!current?.hintAvailable && (run?.kind === "lesson" || !!exercise?.optional);
  const busy = operation !== undefined;
  const blocked = busy || offline || queued || seconds === 0;
  const playbackEnabled = !busy && seconds !== 0 && sheet !== "exit";
  const drafted = typeof answer === "string" ? !!answer.trim() : answer.some(Boolean);
  const optionalSpeaking = speakingIndex === undefined ? undefined : run?.optionalPractice?.[speakingIndex];
  const pendingExit = !!run && !run.result && (queued || busy || drafted && !feedback || seconds !== undefined);
  const completedLesson = run?.status === "complete" && run.result ? run.id : undefined;
  const finishedAt = run?.finishedAt ? Date.parse(run.finishedAt) : undefined;
  useEffect(() => {
    if (completedLesson && finishedAt !== undefined) recordLesson(learner, completedLesson, finishedAt);
  }, [completedLesson, finishedAt, learner, recordLesson]);

  function exit() {
    Keyboard.dismiss();
    if (pendingExit) show("exit");
    else done();
  }
  useEffect(() => {
    if (Platform.OS !== "android") return;
    const back = BackHandler.addEventListener("hardwareBackPress", () => { exit(); return true; });
    return () => back.remove();
  }, [pendingExit, done]);

  const identity = run?.result ? "summary" : run?.document ? 'block-' + run.block : current ? current.id + (feedback ? "-feedback" : "") : "loading";
  useEffect(() => { typing.current = false; }, [identity]);
  function revealAnswer() {
    if (typing.current) requestAnimationFrame(() => { if (typing.current) scroller.current?.scrollToEnd({ animated: false }); });
  }
  useEffect(() => {
    const subscription = Keyboard.addListener("keyboardDidShow", revealAnswer);
    return () => subscription.remove();
  }, []);
  useEffect(() => {
    if (run?.prefetchAudio && !offline) preloadCourseAudio(run.prefetchAudio, download);
  }, [run?.prefetchAudio, download, offline]);
  const feedbackResponse = current && feedback ? formatResponse(current.question, feedback.original, presentation) : undefined;
  const retry = !busy && (offline || queued || seconds === 0 || !run && !!error);
  let primary: { title: string; press: () => void; disabled?: boolean } | undefined;
  if (optionalSpeaking) primary = { title: speakingIndex! + 1 < run!.optionalPractice!.length ? "Next word" : "Back to summary",
    press: () => setSpeakingIndex(speakingIndex! + 1 < run!.optionalPractice!.length ? speakingIndex! + 1 : undefined) };
  else if (run?.result) primary = { title: "Back to journey", press: done };
  else if (retry) primary = { title: seconds === 0 && !offline && !queued ? "Refresh assessment result" : "Retry sync", press: () => sync() };
  else if (busy && run && operation !== "hint") primary = { title: state === "submitting" ? "Checking response…" : state === "advancing" ? "Opening next activity…" : "Syncing lesson…",
    press: () => {}, disabled: true };
  else if (busy) primary = undefined;
  else if (run?.document || feedback || (run && !current)) primary = {
    title: run?.preview && run.document?.title === "Welcome to Japanese" ? "Begin" : "Continue",
    press: () => { void update("next"); }, disabled: blocked,
  };
  else if (current && input) primary = { title: run?.kind === "lesson" ? "Check answer" : "Record answer",
    press: () => { Keyboard.dismiss(); void update("answer"); }, disabled: !answerReady || blocked };
  else if (current) primary = exercise && !exercise.optional
    ? { title: "Pause lesson", press: exit } : { title: "Skip unavailable activity", press: () => { void update("skip"); }, disabled: blocked };
  return <CourseMediaPreferences.Provider value={{ download, speaking }}><KeyboardAvoidingView style={{ flex: 1, backgroundColor: c.bg }}
    behavior={Platform.OS === "ios" ? "padding" : undefined}>
    <View style={{ flex: 1, width: "100%", maxWidth: 570, alignSelf: "center" }}>
      <View style={{ paddingHorizontal: 12 }}><LessonHeader run={run} exit={exit} reduced={reduced} /></View>
      <ScrollView key={identity} ref={scroller} onLayout={revealAnswer} style={{ flex: 1 }} keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 9, paddingBottom: 19, gap: 14 }}>
        {seconds !== undefined && <View accessibilityRole="timer" accessibilityLabel={seconds + " seconds remaining"}>
          <T bold color={seconds < 60 ? c.accent : c.muted}>{seconds === 0 ? "Time’s up" : Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0") + " remaining"}</T>
        </View>}
        {(offline || queued || error) && <LessonPanel style={{ backgroundColor: c.correction }}>
          <View accessibilityLiveRegion="polite"><T bold color={c.caution}>{queued ? "Response saved for sync" : offline ? "Connection interrupted" : "Unable to continue"}</T></View>
          <T>{error || (queued ? "Sync to check whether your response was received." : "Your saved activity is available here. Reconnect to continue.")}</T>
        </LessonPanel>}
        <LessonEntrance key={identity} reduced={reduced}>
          {run?.preview && <T size={12} color={c.muted}>{run.earlyAccess ? "First Steps · Early access" : "First Steps · Development preview"}</T>}
          {optionalSpeaking ? <>
            <TeachingActivity key={speakingIndex} content={optionalSpeaking} readings={readings} rate={initialRate} autoplay={false} enabled={playbackEnabled} />
            <LessonAction secondary title="Skip speaking" press={() => setSpeakingIndex(undefined)} />
          </>
            : run?.result ? <><LessonSummary run={run} readings={readings} />
              {!!run.optionalPractice?.length && <LessonAction secondary title="Optional speaking practice" press={() => setSpeakingIndex(0)} />}
            </>
            : run?.document ? <TeachingActivity content={run.document} lessonKind={run.lessonKind} readings={readings} rate={initialRate}
              autoplay={autoplay} enabled={playbackEnabled} />
            : current && run ? <>
              {!feedback && run.recommendation && <T size={13} color={c.caution}>{run.recommendation.message}</T>}
              <QuestionActivity run={run} answer={answer} change={session.change} blocked={busy || queued || seconds === 0 || sheet === "exit"}
                playbackEnabled={playbackEnabled}
                feedback={!!feedback} rate={initialRate} heard={session.heard} playbackCount={session.playbackCount}
                inputMode={session.inputMode} chooseInput={session.chooseInput} onTextFocus={focused => {
                  typing.current = focused;
                  if (focused) revealAnswer();
                }} />
              {!!feedback && <FeedbackPanel value={feedback} readings={readings} original={feedbackResponse} />}
              {!!feedback && run.contrast && <TeachingActivity content={run.contrast} lessonKind={run.lessonKind}
                readings={readings} rate={initialRate} autoplay={false} enabled={playbackEnabled} />}
            </> : !run && (!error || busy) ? <LoadingScene label="Opening your lesson…" />
            : <ActivityInstruction label="Yamaji · Learn" title={run ? run.title : "Lesson unavailable"}
              instruction={run ? "Continue to the next activity." : undefined} />}
        </LessonEntrance>
      </ScrollView>
      {!!primary && <View style={{ paddingHorizontal: 16, paddingTop: 6, paddingBottom: 8, gap: 3, backgroundColor: c.bg, borderTopWidth: 1, borderColor: c.line }}>
        {!blocked && !feedback && !run?.result && (current && input || optional) && <View style={{ ...row, flexWrap: "wrap", justifyContent: "space-between" }}>
          {current && (hintAvailable || !!current.hints.length) && <Pressable accessibilityRole="button" onPress={() => { Keyboard.dismiss(); show("hint"); }}
            style={{ ...row, minHeight: 44, paddingHorizontal: 3, gap: 5 }}>
            <Lightbulb size={16} color={c.accent} /><T size={14} color={c.caution}>{exercise ? "Transcript" : "Hint"}</T>
          </Pressable>}
          <Pressable accessibilityRole="button" onPress={() => {
            if (exercise && !exercise.optional) { exit(); return; }
            Keyboard.dismiss(); void update(optional ? "next" : "skip");
          }}
            style={{ minHeight: 44, justifyContent: "center", marginLeft: "auto", paddingHorizontal: 3 }}>
            <T size={14} color={c.muted}>{optional ? "Skip " + optional : exercise ? exercise.optional ? "Skip listening" : "Pause lesson" : "Skip question"}</T>
          </Pressable>
        </View>}
        {busy && primary.disabled ? <LoadingSpinner label={primary.title} /> : <LessonAction title={primary.title} press={primary.press} disabled={primary.disabled} />}
      </View>}
    </View>
    {sheet === "hint" && current && <JourneySheet title={exercise ? "Transcript assistance" : "A little help"} eyebrow={run?.title ?? "Lesson"}
      close={() => show(undefined)} reducedMotion={reduced}>
      {!!current.hints.length && current.hints.map((hint, i) => <LessonPanel key={i}><T color={c.muted} size={13}>{exercise ? "Transcript" : 'Hint ' + (i + 1)}</T><T size={16}>{hint}</T></LessonPanel>)}
      {current.hintSound && <CourseAudio audio={current.hintSound} label="Play hint sound" initialRate={initialRate} enabled={playbackEnabled} />}
      {!current.hints.length && <T>{exercise ? "Showing the transcript will record this response as assisted."
        : "Each available hint gives you more guidance. Responses with hints are recorded as assisted."}</T>}
      {operation === "hint" ? <LoadingSpinner label="Loading hint…" /> : hintAvailable && <LessonAction title={exercise ? "Show transcript" : current.hints.length ? "Show next hint" : "Show first hint"}
        disabled={blocked} press={() => { void update("hint"); }} />}
      {!!error && <T color={c.caution}>{error}</T>}
      <LessonAction secondary title="Back to activity" press={() => show(undefined)} />
    </JourneySheet>}
    {sheet === "exit" && <JourneySheet title="Leave this activity?" eyebrow={run?.title ?? "Lesson"} close={() => show(undefined)} reducedMotion={reduced}>
      <T>{busy ? "Yamaji is saving your response." : "You can return to your saved position from the learning journey."}</T>
      {seconds !== undefined && <T color={c.muted}>The assessment timer continues while you are away.</T>}
      <LessonAction title="Keep learning" press={() => show(undefined)} />
      <LessonAction secondary title="Save and exit" disabled={busy} press={done} />
    </JourneySheet>}
  </KeyboardAvoidingView></CourseMediaPreferences.Provider>;
}

