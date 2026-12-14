import React, { useEffect, useRef, useState } from "react";
import { Switch, View } from "react-native";
import { TextInput } from "./theme/typography";
import { apiRequest } from "./api";
import { levels, type Level } from "./study";
import { learningSubjects, type LearningSubject } from "../supabase/functions/_shared/learning";
import { skillLabels, type PlaybackRate, type RatingName, type SmartAnswer, type SmartAssignment, type SmartDashboard, type SmartMode, type SmartPreferences, type SmartSession } from "../supabase/functions/_shared/smart";
import { CourseAudio, TranscriptFeedback, audioExerciseLabel } from "./CourseAudio";
import { LoadingScene } from "./LoadingScene";
import { LoadingSpinner } from "./LoadingSpinner";
import { Button, Chips, Item, Label, Meter, Panel, T, Tap, between, row, useTheme } from "./ui";

const reasons: Record<string, string> = {
  new_item: "New material", due_review: "Due for review", weak_skill: "Reinforce a skill", corrective_contrast: "Practice the distinction",
  practice: "Recall practice", context: "Apply in context", placement: "Placement check",
};
const states = { correct: "Correct", partially_correct: "Partially correct", incorrect: "Let’s review this", uncertain: "Ungraded", skipped: "Skipped", invalid_question: "Question needs review" };

export function SmartLearning({ token, levelOverride, complete }: { token: string; levelOverride?: Level; complete: (id: string) => void }) {
  const c = useTheme();
  const [dashboard, setDashboard] = useState<SmartDashboard>();
  const [session, setSession] = useState<SmartSession>();
  const [settings, setSettings] = useState<SmartPreferences>();
  const [topic, setTopic] = useState<LearningSubject>("Vocabulary");
  const [assessment, setAssessment] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [answer, setAnswer] = useState<SmartAnswer>("");
  const [rating, setRating] = useState<RatingName>();
  const [playbackRate, setPlaybackRate] = useState<PlaybackRate>();
  const locked = useRef(false);
  const tokenRef = useRef(token);
  tokenRef.current = token;
  const activity = session?.activity;
  const exercise = activity?.question.audioExercise;
  const ready = !exercise || playbackRate !== undefined || !!activity?.hints.length;

  function call<T>(path = "", method = "GET", body?: unknown, signal?: AbortSignal) {
    return apiRequest<T>(`/learning${path}`, tokenRef.current, { method, body: body === undefined ? undefined : JSON.stringify(body), signal });
  }
  async function run(operation: () => Promise<void>) {
    if (locked.current) return;
    locked.current = true;
    setBusy(true);
    setError("");
    try { await operation(); }
    catch (reason) { setError(reason instanceof Error ? reason.message : "Smart Learning could not load."); }
    finally { locked.current = false; setBusy(false); }
  }
  useEffect(() => {
    const controller = new AbortController();
    void call<SmartDashboard>("", "GET", undefined, controller.signal).then(setDashboard).catch(reason => {
      if (!controller.signal.aborted) setError(reason instanceof Error ? reason.message : "Smart Learning could not load.");
    });
    return () => controller.abort();
  }, []);
  useEffect(() => { setAnswer(""); setRating(undefined); setPlaybackRate(undefined); }, [activity?.id]);

  function start(mode: SmartMode = "smart", subject?: LearningSubject) {
    return run(async () => {
      const previous = dashboard?.active;
      setSession(previous
        ? await call<SmartSession>(`/sessions/${previous}`)
        : await call<SmartSession>("/sessions", "POST", { mode, subject, level: levelOverride }));
      setAssessment(false);
    });
  }
  function step(action: string) {
    if (!session) return;
    void run(async () => {
      const payload = action === "hint" ? { assignment: activity?.id, seen: activity?.hints.length }
        : ["answer", "skip", "reveal", "report"].includes(action) ? {
          assignment: activity?.id, requestId: activity?.id, answer: action === "answer" ? answer : null,
          playbackRate: action === "answer" ? playbackRate : undefined,
          override: rating && action === "answer" ? { rating, reason: "Learner recall rating" } : undefined,
        } : {};
      const updated = await call<SmartSession>(`/sessions/${session.id}/${action}`, "POST", payload);
      setSession(updated);
      if (updated.summary && updated.summary.attempted > 0) complete(updated.id);
    });
  }
  async function refresh() { setDashboard(await call<SmartDashboard>()); }

  const problem = error ? <View accessibilityLiveRegion="polite"><T color={c.accent}>{error}</T></View> : null;
  if (session) {
    if (session.summary) {
      const summary = session.summary;
      return <Panel>
        <T display size={26}>Session complete</T>
        <T bold>{summary.correct} correct · {summary.partial} partial · {summary.skipped} skipped · {summary.ungraded} ungraded</T>
        <T>{summary.independent.correct} of {summary.independent.count} correct independently · {summary.assisted.correct} of {summary.assisted.count} with hints</T>
        <T>{summary.newItems} introduced · {summary.reviewed} reviewed · {summary.due} reviews due</T>
        {!!summary.skills.length && <T color={c.muted}>{summary.skills.map(skill => skillLabels[skill]).join(" · ")}</T>}
        <T bold>Next up · {summary.recommendation}</T>
        {problem}
        {busy && <LoadingSpinner label="Loading your learning plan…" />}
        <Button title="Back to Smart Learning" disabled={busy} onPress={() => { void run(async () => { await refresh(); setSession(undefined); }); }} />
      </Panel>;
    }
    return <View style={{ gap: 14 }}>
      <Panel>
        <Label>{session.mode === "diagnostic" ? "PLACEMENT" : "SMART LEARNING"} · {session.completed} OF {session.budget}</Label>
        <Meter value={(100 * session.completed) / session.budget} />
        {busy && <LoadingSpinner label="Updating your learning session…" />}
        {activity && <>
          <T color={c.muted}>{reasons[activity.reason] ?? "Practice"} · {skillLabels[activity.question.skill]} · {activity.question.level}</T>
          {!!activity.question.context && <T size={dashboard?.preferences.largerText ? 24 : 19}>{activity.question.context}</T>}
          <T display size={dashboard?.preferences.largerText ? 34 : 26}>{activity.question.prompt}</T>
          {!!activity.question.support && <T color={c.muted}>{activity.question.support}</T>}
          {exercise && <CourseAudio key={activity.id} audio={exercise.audio} label={audioExerciseLabel(exercise)} enabled={!busy}
            onPlayed={rate => setPlaybackRate(previous => previous ? Math.min(previous, rate) as PlaybackRate : rate)} />}
          {!activity.feedback ? <>
            <T color={c.muted}>{activity.question.instruction}</T>
            <SmartInput activity={activity} answer={answer} change={setAnswer} disabled={busy} />
            {activity.hints.map((hint, i) => <T key={i}>Hint {i + 1} · {hint}</T>)}
            {activity.reason === "due_review" && <>
              <T size={13} color={c.muted}>Recall rating is automatic. Optionally tell Yamaji how difficult this was.</T>
              <Chips items={["Auto", "Again", "Hard", "Good", "Easy"] as const} value={rating ?? "Auto"}
                choose={value => setRating(value === "Auto" ? undefined : value)} />
            </>}
            {problem}
            <Button title="Check answer" disabled={busy || !ready || (typeof answer === "string" ? !answer.trim() : !answer.length)} onPress={() => step("answer")} />
            <View style={{ ...row, flexWrap: "wrap" }}>
              {activity.hintAvailable && <Button plain title={exercise ? "Use transcript" : "Get a hint"} disabled={busy} onPress={() => step("hint")} />}
              {session.mode !== "diagnostic" && <Button plain title="Reveal answer" disabled={busy} onPress={() => step("reveal")} />}
              <Button plain title={exercise?.optional ? "Skip listening" : "Skip"} disabled={busy} onPress={() => step("skip")} />
              <Button plain title="Flag ambiguity" disabled={busy} onPress={() => step("report")} />
            </View>
          </> : <>
            <View accessibilityLiveRegion="polite"><T bold size={22}>{activity.feedback.match === "revealed" ? "Answer revealed" : states[activity.feedback.status]}</T></View>
            {!!activity.feedback.expected && <T bold>{activity.feedback.expected}{activity.feedback.reading ? ` · ${activity.feedback.reading}` : ""}</T>}
            <T>{activity.feedback.explanation}</T>
            {activity.feedback.audio && <TranscriptFeedback audio={activity.feedback.audio} />}
            {!!activity.feedback.correction && <T color={c.muted}>{activity.feedback.correction}</T>}
            {activity.feedback.item && <T size={13} color={c.muted}>Next review {new Date(activity.feedback.item.due).toLocaleString()} · {activity.feedback.item.final}</T>}
            {problem}
            <Button title={session.completed >= session.budget ? "See summary" : "Next activity"} disabled={busy} onPress={() => step("next")} />
          </>}
        </>}
        {!activity && <>{problem}<Button title="Continue" disabled={busy} onPress={() => step("next")} /></>}
      </Panel>
      <View style={{ ...row, flexWrap: "wrap" }}>
        <Button plain title="Pause session" disabled={busy} onPress={() => { if (dashboard) setDashboard({ ...dashboard, active: session.id }); setSession(undefined); }} />
        <Button plain title="End session" disabled={busy} onPress={() => step("complete")} />
      </View>
    </View>;
  }
  if (!dashboard) return error
    ? <Panel>{problem}<Button title="Try again" onPress={() => { void run(refresh); }} /></Panel>
    : <LoadingScene label="Loading your learning plan…" />;
  if (settings) return <Preferences settings={settings} change={setSettings} busy={busy} error={problem} cancel={() => setSettings(undefined)}
    save={() => { void run(async () => { await call<SmartPreferences>("/preferences", "PATCH", settings); await refresh(); setSettings(undefined); }); }} />;
  return <View style={{ gap: 14 }}>
    <Panel>
      <Label>{levelOverride ?? dashboard.preferences.level} · ABOUT {Math.min(dashboard.preferences.sessionMinutes, dashboard.preferences.dailyMinutes)} MIN</Label>
      <T display size={27}>{dashboard.recommendation}</T>
      <T color={c.muted}>{dashboard.reason}</T>
      <T>{dashboard.due} reviews due · {dashboard.today} of {dashboard.preferences.newLimit} new items today</T>
      <T color={c.muted}>{dashboard.mastered} skills mastered</T>
      {problem}
      {busy && <LoadingSpinner label="Opening your learning session…" />}
      <Button disabled={busy} title={dashboard.active ? "Resume learning" : "Start learning"} onPress={() => { void start(); }} />
    </Panel>
    {!!dashboard.weak.length && <Panel><Label>SKILLS TO REVISIT</Label>{dashboard.weak.slice(0, 4).map(item => <View key={`${item.concept}:${item.skill}`} style={between}>
      <T bold style={{ flex: 1 }}>{item.title}</T><T size={13} color={c.muted}>{skillLabels[item.skill]}</T>
    </View>)}</Panel>}
    <Panel>
      <Item title="Learning preferences" info="Goals, session length and accessibility" onPress={() => setSettings(dashboard.preferences)} />
      {!dashboard.active && <Item title="Assessments" info="Placement, topic practice and mastery checkpoints" onPress={() => setAssessment(value => !value)} />}
      {assessment && !dashboard.active && <>
        <Button plain disabled={busy} title="Start placement check" onPress={() => { void start("diagnostic"); }} />
        <Label>TOPIC</Label>
        <Chips items={learningSubjects} value={topic} choose={setTopic} />
        <Button plain disabled={busy} title="Start topic assessment" onPress={() => { void start("topic", topic); }} />
        <Button plain disabled={busy} title="Start mastery checkpoint" onPress={() => { void start("checkpoint"); }} />
      </>}
    </Panel>
  </View>;
}

export function SmartInput({ activity, answer, change, disabled }: { activity: SmartAssignment; answer: SmartAnswer; change: (value: SmartAnswer) => void; disabled: boolean }) {
  const c = useTheme();
  const q = activity.question;
  if (q.input === "text") {
    const japanese = q.responseStyle === "japanese-sentence";
    return <View style={{ gap: 6 }}>
      <TextInput accessibilityLabel={japanese ? "Answer in Japanese" : "Answer"} value={typeof answer === "string" ? answer : ""} onChangeText={change}
        autoCapitalize="none" autoCorrect={false} editable={!disabled} maxLength={240} multiline={japanese} scrollEnabled
        placeholder={japanese ? "日本語で入力してください" : "Type your answer"} placeholderTextColor={c.muted}
        style={{ minHeight: japanese ? 78 : 52, maxHeight: 172, padding: 12, fontSize: 21, color: c.ink, backgroundColor: c.bg, borderWidth: 1, borderColor: c.line, borderRadius: 10, textAlignVertical: japanese ? "top" : "center" }} />
      {japanese && <T size={12} color={c.muted}>Switch to a Japanese keyboard. You can add one in your device’s keyboard settings.</T>}
    </View>;
  }
  const ordered = Array.isArray(answer) ? answer : [];
  const opts = q.options ?? [];
  const tile = (id: string, selected: boolean, onPress: () => void) => {
    const title = opts.find(item => item.id === id)?.text ?? id;
    return <Tap key={id} label={q.input === "order" && selected ? `Remove ${title}` : title} selected={selected} disabled={disabled} onPress={onPress}
      style={{ minHeight: 48, padding: 12, justifyContent: "center", borderRadius: 9, backgroundColor: selected ? c.wash : c.rail }}><T>{title}</T></Tap>;
  };
  if (q.input === "order") return <>
    <View style={{ ...row, flexWrap: "wrap", minHeight: 50 }}>{ordered.map(id => tile(id, true, () => change(ordered.filter(item => item !== id))))}</View>
    <View style={{ ...row, flexWrap: "wrap" }}>{opts.filter(opt => !ordered.includes(opt.id)).map(opt => tile(opt.id, false, () => change([...ordered, opt.id])))}</View>
  </>;
  return <View style={{ gap: 8 }}>{opts.map(opt => tile(opt.id, opt.id === answer, () => change(opt.id)))}</View>;
}

function Preferences({ settings, change, busy, error, cancel, save }: {
  settings: SmartPreferences; change: (value: SmartPreferences) => void; busy: boolean; error: React.ReactNode; cancel: () => void; save: () => void;
}) {
  const c = useTheme();
  const numbers = [
    ["dailyMinutes", "Daily goal", [5, 10, 15, 20, 30, 45, 60]], ["sessionMinutes", "Session length", [3, 5, 10, 15, 20, 30]],
    ["newLimit", "Maximum new items per day", [0, 3, 5, 8, 12, 20, 30]],
  ] as const;
  const switches = [["showHints", "Show hint controls"], ["showReadings", "Show reading support where available"],
    ["largerText", "Larger question text"], ["prioritizeReviews", "Prioritize due reviews"]] as const;
  return <Panel>
    <T display size={25}>Learning preferences</T>
    <Label>JLPT TARGET</Label><Chips items={levels} value={settings.level} choose={level => change({ ...settings, level })} />
    {numbers.map(([key, title, options]) => <View key={key} style={{ gap: 6 }}>
      <T bold>{title}{key !== "newLimit" ? " (minutes)" : ""}</T>
      <Chips items={[...new Set([...options, settings[key]])].sort((a, b) => a - b).map(String)} value={String(settings[key])} choose={value => change({ ...settings, [key]: Number(value) })} />
    </View>)}
    <T bold>Answer preference</T>
    <Chips items={["Flexible", "Japanese", "English"] as const} value={({ flexible: "Flexible", japanese: "Japanese", english: "English" } as const)[settings.answerPreference]}
      choose={value => change({ ...settings, answerPreference: value === "Japanese" ? "japanese" : value === "English" ? "english" : "flexible" })} />
    <T bold>Input preference</T>
    <Chips items={["Balanced", "Typed", "Choices"] as const} value={({ balanced: "Balanced", typed: "Typed", choices: "Choices" } as const)[settings.inputPreference]}
      choose={value => change({ ...settings, inputPreference: value === "Typed" ? "typed" : value === "Choices" ? "choices" : "balanced" })} />
    <T bold>Study subjects</T>
    <View style={{ ...row, flexWrap: "wrap" }}>{learningSubjects.map(subject => {
      const selected = settings.subjects.includes(subject);
      return <Tap key={subject} selected={selected} onPress={() => {
        const subjects = selected ? settings.subjects.filter(value => value !== subject) : [...settings.subjects, subject];
        if (subjects.length) change({ ...settings, subjects });
      }} style={{ padding: 10, minHeight: 44, justifyContent: "center", borderRadius: 10, backgroundColor: selected ? c.wash : c.rail }}><T>{subject}</T></Tap>;
    })}</View>
    {switches.map(([key, label]) => <View key={key} style={between}>
      <T style={{ flex: 1 }}>{label}</T><Switch accessibilityLabel={label} value={settings[key]} onValueChange={value => change({ ...settings, [key]: value })} />
    </View>)}
    {error}
    {busy && <LoadingSpinner label="Saving learning preferences…" />}
    <View style={row}><Button title="Save preferences" disabled={busy} onPress={save} /><Button plain title="Cancel" disabled={busy} onPress={cancel} /></View>
  </Panel>;
}
