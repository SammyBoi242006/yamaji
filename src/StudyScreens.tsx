import React, { useCallback, useEffect, useRef, useState } from "react";
import { DailyKanji } from "./DailyKanji";
import { StrokeDiagram } from "./StrokeDiagram";
import { LoadingScene } from "./LoadingScene";
import { LoadingSpinner } from "./LoadingSpinner";
import { apiRequest } from "./api";
import { AppState, Modal, ScrollView, View, useWindowDimensions } from "react-native";
import { TextInput } from "./theme/typography";
import * as Speech from "expo-speech";
import { japaneseVoice, speechRates } from "./Pronunciation";
import Timer from "lucide-react-native/icons/timer";
import X from "lucide-react-native/icons/x";
import { LessonAction, useLessonColors } from "./lesson/LessonUI";
import { formatClock, presentPrompt, secondsUntil } from "./quizPresentation";
import { Waves } from "./CharacterFrame";
import Volume2 from "lucide-react-native/icons/volume-2";
import { exerciseLabels, mockMinutes, mockSections, type GradedAnswer, type LearningAnswer, type LearningDeck, type LearningQuestion, type LearningRequest } from "../supabase/functions/_shared/learning";
import Check from "lucide-react-native/icons/check";
import {
  T,
  dark,
  Tap,
  Label,
  Panel,
  Button,
  Meter,
  between,
  row,
  useTheme,
} from "./ui";
import {
  Entry,
  Session,
  reviewAnswers,
} from "./study";
export function AudioButton({ text, speed, title = "Play Japanese" }: { text: string; speed: number; title?: string }) {
  const c = useTheme();
  const [message, setMessage] = useState("");
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      void Speech.stop();
    };
  }, [text]);
  async function play() {
    try {
      const voice = await japaneseVoice();
      if (!alive.current) return;
      if (!voice) {
        setMessage(
          "A Japanese voice is unavailable on this device. Transcript · " +
            text,
        );
        return;
      }
      await Speech.stop();
      if (!alive.current) return;
      setMessage("");
      Speech.speak(text, {
        language: "ja-JP",
        voice: voice.identifier,
        rate: speechRates[speed],
        onError: () => {
          if (alive.current)
            setMessage("Playback unavailable. Transcript · " + text);
        },
      });
    } catch {
      if (alive.current)
        setMessage("Playback unavailable. Transcript · " + text);
    }
  }
  return (
    <View style={{ gap: 6 }}>
      <Tap onPress={play} style={{ ...row, minHeight: 44 }}>
        <Volume2 color={c.accent} size={20} />
        <T color={c.accent} bold>
          {title}
        </T>
      </Tap>
      {!!message && <T size={13}>{message}</T>}
    </View>
  );
}
export function EntryDetail({
  entry,
  speed,
  learned,
  toggle,
  readings,
}: {
  entry: Entry;
  speed: number;
  learned: boolean;
  toggle: () => void;
  readings: boolean;
}) {
  const c = useTheme();
  const [before, ...after] = entry.example.split(entry.term);
  return <View style={{ gap: 14 }}>
    <View style={{ borderRadius: 23, backgroundColor: c.surface, overflow: "hidden" }}>
      <DailyKanji entry={entry} learned={learned} expanded readings={readings}/>
      <View style={{ paddingHorizontal: 17, paddingVertical: 4 }}>
        <AudioButton title="Hear the reading" text={entry.reading} speed={speed}/>
      </View>
    </View>
    {!!entry.example && <View style={{ backgroundColor: c.surface, borderRadius: 21, padding: 18, gap: 9 }}>
      <Label>IN A SENTENCE</Label>
      <T size={23} style={{ lineHeight: 35 }}>{before}{after.map((part, i) =>
        <React.Fragment key={i}><T size={23} bold color={c.accent} style={{ backgroundColor: c.wash }}>{entry.term}</T>{part}</React.Fragment>
      )}</T>
      {!!entry.translation && <T color={c.muted}>{entry.translation}</T>}
      <AudioButton title="Hear the sentence" speed={speed} text={entry.example}/>
    </View>}
    <Button title={learned ? "Mark as learning" : "Mark as learned"} onPress={toggle}/>
    <StrokeDiagram key={entry.term} character={entry.term} readings={readings}/>
  </View>;
}
export function Quiz({
  readAloud, speed, plan, timeLimit, examMinutes = mockMinutes, complete, token, exit, stay, close, listening = false,
}: {
  readAloud: boolean;
  speed: number;
  plan: LearningRequest;
  timeLimit: number;
  examMinutes?: number;
  complete: (s: Session) => void;
  token: string;
  exit: { leave: () => void } | null;
  stay: () => void;
  close: () => void;
  listening?: boolean;
}) {
  const c = useTheme();
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const [deck, setDeck] = useState<LearningDeck>();
  const [answers, setAnswers] = useState<LearningAnswer[]>([]);
  const [choice, setChoice] = useState<LearningAnswer>(null);
  const isMock = plan.mode === "mock";
  const duration = isMock ? examMinutes * 60 : timeLimit;
  const [secondsLeft, setSecondsLeft] = useState(duration);
  const [loading, setLoading] = useState(true);
  const [grading, setGrading] = useState(false);
  const [error, setError] = useState("");
  const [attempt, retry] = useState(0);
  const [spoken, setSpoken] = useState<LearningQuestion>();
  const started = useRef(0);
  const deadline = useRef(0);
  const submittedOnExpiry = useRef(false);
  const submission = useRef<AbortController | null>(null);
  const tokenRef = useRef(token);
  tokenRef.current = token;

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");
    apiRequest<LearningDeck>("/practice/learning", tokenRef.current, {
      method: "POST",
      signal: controller.signal,
      body: JSON.stringify(plan),
    }).then(result => {
      if (controller.signal.aborted) return;
      started.current = Date.now();
      deadline.current = started.current + duration * 1000;
      setDeck(result);
    }).catch(reason => {
      if (!controller.signal.aborted) setError(reason instanceof Error ? reason.message : "Questions could not be loaded.");
    }).finally(() => {
      if (!controller.signal.aborted) setLoading(false);
    });
    return () => controller.abort();
  }, [plan, attempt, duration]);

  useEffect(() => () => submission.current?.abort(), []);

  const total = deck?.questions.length ?? 0;
  const q = deck?.questions[answers.length];
  const mockExpired = isMock && secondsLeft === 0;
  const timedOut = !isMock && duration > 0 && secondsLeft === 0;
  const order = Array.isArray(choice) ? choice : [];
  const hasAnswer = q?.format === "order" ? order.length === q.options.length : typeof choice === "string" && !!choice.trim();
  useEffect(() => {
    if (!q || !duration || timedOut || mockExpired) return;
    const tick = () => setSecondsLeft(secondsUntil(deadline.current, Date.now()));
    const timer = setInterval(tick, 250);
    const app = AppState.addEventListener("change", state => { if (state === "active") tick(); });
    return () => { clearInterval(timer); app.remove(); };
  }, [q, duration, timedOut, mockExpired]);

  useEffect(() => {
    if (!readAloud || !spoken) return;
    let active = true;
    void japaneseVoice().then(voice => {
      if (active && voice) Speech.speak(spoken.term, { language: "ja-JP", voice: voice.identifier, rate: speechRates[speed] });
    }).catch(() => {});
    return () => { active = false; void Speech.stop(); };
  }, [spoken, readAloud, speed]);

  const submit = useCallback(async (lastChoice: LearningAnswer = choice) => {
    if (!deck?.questions.length || submission.current) return;
    const controller = new AbortController();
    submission.current = controller;
    setGrading(true);
    setError("");
    const selected = [...answers, lastChoice];
    const finishedAt = plan.mode === "mock" ? Math.min(deadline.current, Date.now()) : Date.now();
    try {
      const result = await apiRequest<{ results: GradedAnswer[] }>("/practice/learning/submit", token, {
        method: "POST",
        signal: controller.signal,
        body: JSON.stringify({ ticket: deck.ticket, answers: selected }),
      });
      if (controller.signal.aborted) return;
      const graded = deck.questions.map((question, i) => {
        const answer = result.results[i];
        if (!answer) throw new Error("Results could not be matched to your quiz. Try again.");
        return {
          question: {
            id: question.id,
            level: question.level,
            prompt: question.prompt,
            options: question.format === "kana" ? [] : question.options.map(option => option.text),
            answer: answer.answer,
            explanation: answer.explanation,
            itemKey: question.itemKey,
            type: question.type,
            subject: question.subject,
            section: question.section,
            term: question.term,
            passage: question.passage,
          },
          choice: answer.choice,
          correct: answer.correct,
        };
      });
      complete({
        id: String(started.current),
        time: finishedAt,
        mode: listening ? "Listening" : plan.subjects.length === 1 ? plan.subjects[0] : "Mixed",
        subjects: listening ? undefined : plan.subjects,
        activity: plan.mode,
        level: plan.levels[0],
        levels: [...plan.levels],
        seconds: Math.max(1, Math.round((finishedAt - started.current) / 1000)),
        answers: graded,
      });
    } catch (reason) {
      if (controller.signal.aborted) return;
      setError(reason instanceof Error ? reason.message : "The quiz could not be submitted. Try again.");
      setGrading(false);
      submission.current = null;
    }
  }, [answers, choice, complete, deck, plan, token, listening]);

  useEffect(() => {
    if (!mockExpired || submittedOnExpiry.current) return;
    submittedOnExpiry.current = true;
    void submit();
  }, [mockExpired, submit]);

  function updateChoice(value: LearningAnswer) {
    if (grading || timedOut || (duration && Date.now() >= deadline.current)) return;
    setChoice(value);
  }

  function advance(skip = false) {
    if (!q || grading) return;
    if (mockExpired || (isMock && Date.now() >= deadline.current)) {
      void submit();
      return;
    }
    if (!skip && !hasAnswer && !timedOut) return;
    if (answers.length + 1 === total) {
      void submit(skip ? null : choice);
      return;
    }
    if (!isMock && q.subject === "Kanji") setSpoken(q);
    setAnswers([...answers, skip ? null : choice]);
    setChoice(null);
    if (!isMock) {
      deadline.current = Date.now() + duration * 1000;
      setSecondsLeft(duration);
    }
    setError("");
    scroll.current?.scrollTo({ y: 0, animated: false });
  }

  const expired = timedOut || mockExpired;
  const urgent = secondsLeft <= (isMock ? 60 : 5);
  const clock = isMock ? formatClock(secondsLeft) : secondsLeft + "s";
  const last = answers.length + 1 === total;
  const blocked = expired || grading;
  return (
    <View style={{ flex: 1, width: "100%", maxWidth: 620, alignSelf: "center" }}>
      <View style={{ ...row, paddingHorizontal: 14, paddingVertical: 8 }}>
        <Tap label="Exit quiz" onPress={close} style={{ width: 44, height: 44, borderRadius: 22,
          backgroundColor: c.surface, alignItems: "center", justifyContent: "center" }}>
          <X size={20} color={c.ink}/>
        </Tap>
        <View style={{ flex: 1, gap: 7 }}>
          <T bold size={14}>{q ? `Question ${answers.length + 1} of ${total}` : isMock ? "Sample test" : "Practice"}</T>
          {!!q && <Meter value={100 * (answers.length + 1) / total}/>}
        </View>
        {q && (isMock || timeLimit > 0) && <View accessible accessibilityLabel={expired ? "Time’s up" :
          `${secondsLeft} seconds left for this ${isMock ? "test" : "question"}`}
          style={{ ...row, gap: 5, backgroundColor: urgent ? "#FDE3D6" : c.surface, paddingHorizontal: 12, minHeight: 41, borderRadius: 16 }}>
          <Timer size={18} color={urgent ? "#A33417" : c.accent}/>
          <T bold color={urgent ? "#A33417" : c.ink} style={{ fontVariant: ["tabular-nums"] }}>{expired ? "Time’s up" : clock}</T>
        </View>}
      </View>
      <ScrollView ref={scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}
        contentContainerStyle={{ flexGrow: 1, gap: 16, paddingHorizontal: 17, paddingTop: 10, paddingBottom: 18 }}>
        {loading ? <LoadingScene label="Preparing your questions…" /> : !q ? (
          <Panel>
            <T>{error || "No questions are available for these subjects and levels yet."}</T>
            {!!error && <Button title="Try again" onPress={() => retry(value => value + 1)} />}
          </Panel>
        ) : <>
          {q.section && <T bold size={14}>{q.section} · Section {mockSections.indexOf(q.section) + 1} of {mockSections.length}</T>}
          <PromptCard key={q.id} question={q} listening={listening} speed={speed}/>
          <QuestionInput key={"input-" + q.id} question={q} choice={choice} update={updateChoice} disabled={blocked} />
          {timedOut && <T color={c.muted} size={14}>{hasAnswer || order.length ? "Time’s up. Your answer is locked." : "Time’s up. This question will count as unanswered."}</T>}
          {!exit && !!error && <T size={14}>{error}</T>}
          {grading && !exit && <LoadingSpinner label="Submitting your answers…" />}
          <View style={{ flexGrow: 1, justifyContent: "flex-end", gap: 6 }}>
            <LessonAction title={grading ? "Submitting…" : last || mockExpired ? isMock ? "Submit test" : "Submit quiz" : "Next question"}
              disabled={grading || (!hasAnswer && !expired)} press={() => advance()} />
            <View style={{ ...row, justifyContent: "center", flexWrap: "wrap" }}>
              {isMock && !mockExpired && !hasAnswer && !last &&
                <Tap disabled={grading} onPress={() => advance(true)} style={{ padding: 12 }}><T bold color={c.accent}>Skip question</T></Tap>}
              {!mockExpired && (!last || (!hasAnswer && !timedOut)) &&
                <Tap disabled={grading} onPress={close} style={{ padding: 12 }}><T color={c.muted}>Submit early</T></Tap>}
            </View>
          </View>
        </>}
      </ScrollView>
      {exit && (
        <Modal transparent animationType="fade" onRequestClose={stay}>
          <View style={{ flex: 1, justifyContent: "center", padding: 24, backgroundColor: "rgba(0,0,0,0.55)" }}>
            <Panel>
              <T display size={25}>{isMock ? "End this test?" : "End this quiz?"}</T>
              <T color={c.muted}>Submit now to see your score. Unanswered questions count toward the total.</T>
              {!!q && duration > 0 && <T bold>{expired ? "Time’s up" : clock + " remaining"}</T>}
              {!!error && deck && <T size={13} color={c.accent}>{error}</T>}
              {grading && <LoadingSpinner label="Submitting your answers…" />}
              <Button title={grading ? "Submitting…" : "Submit and end"} disabled={!q || grading} onPress={() => { void submit(); }} />
              <Button title="End without submitting" plain disabled={grading} onPress={exit.leave} />
              <Button title="Keep practicing" plain onPress={stay} />
            </Panel>
          </View>
        </Modal>
      )}
    </View>
  );
}
function PromptCard({ question, speed, listening }: { question: LearningQuestion; speed: number; listening: boolean }) {
  const c = useLessonColors();
  const { prompt, type, passage } = question;
  const { display, instruction } = presentPrompt(question);
  return <View style={{ gap: 14, paddingHorizontal: 18, paddingTop: 17, paddingBottom: 34,
    backgroundColor: c.surface, borderRadius: 24, overflow: "hidden", borderColor: c.line, borderWidth: 1, borderBottomWidth: 4 }}>
    <Waves/>
    <View style={between}>
      <View style={{ backgroundColor: c.selected, paddingHorizontal: 11, paddingVertical: 6, borderRadius: 11, flexShrink: 1 }}>
        <T bold size={13} color={c.positive}>{listening ? "Listening" : exerciseLabels[type]}</T>
      </View>
      <Label>{question.level}</Label>
    </View>
    {passage && (listening ? <AudioButton text={passage} speed={speed} title="Play passage"/>
      : <T size={18} style={{ lineHeight: 30, padding: 13, borderRadius: 15, backgroundColor: c.rail }}>{passage}</T>)}
    <T bold size={display ? 19 : prompt.length > 65 ? 20 : 24}>{instruction}</T>
    {!!display && <T size={display.length > 8 ? 28 : display.length > 2 ? 39 : 61}
      style={{ textAlign: "center", paddingVertical: 4 }}>{display}</T>}
  </View>;
}

function QuestionInput({ question, choice, update, disabled }: {
  question: LearningQuestion;
  choice: LearningAnswer;
  update: (answer: LearningAnswer) => void;
  disabled: boolean;
}) {
  const c = useLessonColors();
  const { width } = useWindowDimensions();
  if (question.format === "kana") return <View style={{ gap: 8 }}>
    <T bold size={14} color={c.positive}>Answer in Japanese · Hiragana or katakana</T>
    <TextInput
      accessibilityLabel="Answer in Japanese using hiragana or katakana"
      placeholder="Type the reading in kana"
      placeholderTextColor={c.muted}
      value={typeof choice === "string" ? choice : ""}
      onChangeText={update}
      autoCapitalize="none"
      autoCorrect={false}
      maxLength={100}
      editable={!disabled}
      style={{ minHeight: 65, padding: 14, fontSize: 22, color: c.ink, backgroundColor: c.surface, borderWidth: 1.5,
        borderBottomWidth: 4, borderColor: choice ? c.selection : c.line, borderRadius: 18, textAlign: "center" }}
    />
  </View>;

  if (question.format === "order") {
    const order = Array.isArray(choice) ? choice : [];
    const tile = (id: string, placed: boolean) => {
      const option = question.options.find(o => o.id === id)!;
      const used = !placed && order.includes(id);
      return <Tap key={id} label={(placed ? "Remove " : "Add ") + option.text} disabled={disabled || used}
        onPress={() => update(placed ? order.filter(item => item !== id) : [...order, id])}
        style={{ backgroundColor: placed ? c.selected : used ? c.rail : c.surface, padding: 11, minHeight: 49,
          borderRadius: 15, borderColor: placed ? c.selection : c.line, borderWidth: 1, borderBottomWidth: 4 }}>
        <T size={18} color={used ? "transparent" : c.ink}>{option.text}</T>
      </Tap>;
    };
    return <View style={{ gap: 14 }}>
      <View style={{ ...row, flexWrap: "wrap", minHeight: 82, padding: 12, backgroundColor: c.raised, borderRadius: 18 }}>
        {order.length ? order.map(id => tile(id, true)) : <T color={c.muted}>Build the Japanese sentence. Tap again to remove a tile.</T>}
      </View>
      <View style={{ ...row, flexWrap: "wrap", justifyContent: "center" }}>{question.options.map(o => tile(o.id, false))}</View>
    </View>;
  }

  const grid = width >= 340 && question.options.every(o => o.text.length <= 13);
  return <View style={{ flexDirection: "row", flexWrap: "wrap", margin: -5 }}>
    {question.options.map((option, i) => {
      const on = option.id === choice;
      return <View key={option.id} style={{ width: grid ? "50%" : "100%", padding: 5 }}>
        <Tap selected={on} disabled={disabled} onPress={() => update(option.id)}
          style={{ flex: 1, flexDirection: grid ? "column" : "row", alignItems: "center", gap: 8, padding: 12,
            justifyContent: "center", minHeight: grid ? 90 : 62, borderWidth: 1.5, borderBottomWidth: 5, borderRadius: 19,
            borderColor: on ? c.selection : c.line, backgroundColor: on ? c.selected : c.surface }}>
          <View style={{ width: 24, height: 24, alignItems: "center", justifyContent: "center", borderRadius: 9,
            backgroundColor: on ? c.selection : c.rail }}>
            <T bold size={12} color={on ? c.bg : c.muted}>{String.fromCharCode(65 + i)}</T>
          </View>
          <T bold={on} size={grid ? 20 : 17} style={grid ? { textAlign: "center" } : { flex: 1 }}>{option.text}</T>
        </Tap>
      </View>;
    })}
  </View>;
}

function ReviewAnswer({ value, missed = false }: { value: string; missed?: boolean }) {
  const c = useLessonColors();
  const night = c.bg === dark.bg;
  const color = missed ? night ? "#FFC1AD" : "#973E25" : c.positive;
  const Icon = missed ? X : Check;
  return <View style={{ flex: 1, minWidth: 0, gap: 7, paddingHorizontal: 12, paddingVertical: 13,
    backgroundColor: missed ? night ? "#482E2C" : "#FCE7E0" : c.selected }}>
    <View style={{ ...row, gap: 5 }}>
      <Icon size={15} strokeWidth={3} color={color}/>
      <T bold size={12} style={{ flexShrink: 1 }} color={color}>{missed ? "Your answer" : "Correct answer"}</T>
    </View>
    <T bold size={17} color={c.ink}>{value || "Unanswered"}</T>
  </View>;
}

export function Result({ session }: { session: Session }) {
  const c = useLessonColors();
  if (!session.answers.length) return <T>No questions to review</T>;
  return <View style={{ width: "100%", maxWidth: 620, alignSelf: "center", gap: 15 }}>
    {reviewAnswers(session).map(item =>
      <View key={item.number} style={{ padding: 15, gap: 14, backgroundColor: c.surface, borderRadius: 22,
        borderColor: c.line, borderWidth: 1, borderBottomWidth: 4 }}>
        <View style={{ ...row, alignItems: "flex-start" }}>
          <View style={{ backgroundColor: c.rail, borderRadius: 10, paddingHorizontal: 9, paddingVertical: 6 }}>
            <T bold size={13} color={c.muted}>Q{item.number}</T>
          </View>
          <T bold size={17} style={{ flex: 1, lineHeight: 25 }}>{item.prompt}</T>
        </View>
        <View style={{ flexDirection: "row", borderRadius: 15, overflow: "hidden", gap: 3 }}>
          <ReviewAnswer value={item.correct}/>
          {!item.right && <ReviewAnswer missed value={item.choice}/>}
        </View>
        {!item.right && <T color={c.muted} size={14} style={{ lineHeight: 21 }}>{item.explanation}</T>}
      </View>
    )}
  </View>;
}
