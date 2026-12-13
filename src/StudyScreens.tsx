import React, { useCallback, useEffect, useRef, useState } from "react";
import { StrokeDiagram } from "./StrokeDiagram";
import { LoadingScene } from "./LoadingScene";
import { LoadingSpinner } from "./LoadingSpinner";
import { apiRequest } from "./api";
import { AppState, Modal, View } from "react-native";
import { TextInput } from "./theme/typography";
import Slider from "@react-native-community/slider";
import * as Speech from "expo-speech";
import { japaneseVoice, speechRates } from "./Pronunciation";
import BookOpen from "lucide-react-native/icons/book-open";
import Headphones from "lucide-react-native/icons/headphones";
import Volume2 from "lucide-react-native/icons/volume-2";
import { exerciseLabels, mockMinutes, mockSections, type GradedAnswer, type LearningAnswer, type LearningDeck, type LearningQuestion, type LearningRequest } from "../supabase/functions/_shared/learning";
import { reviewKey, type ReviewCards } from "./learningProgress";
import {
  T,
  Tap,
  Label,
  Panel,
  Button,
  Chips,
  Meter,
  between,
  row,
  useTheme,
} from "./ui";
import {
  Entry,
  Question,
  Level,
  Session,
  PracticeSkill,
  PracticeSubject,
  levels,
  practiceSubjects,
  score,
  isCorrect,
  sessionTitle,
} from "./study";
export function AudioButton({ text, speed }: { text: string; speed: number }) {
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
          "A Japanese voice is unavailable on this device. Transcript Â· " +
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
            setMessage("Playback unavailable. Transcript Â· " + text);
        },
      });
    } catch {
      if (alive.current)
        setMessage("Playback unavailable. Transcript Â· " + text);
    }
  }
  return (
    <View style={{ gap: 6 }}>
      <Tap onPress={play} style={{ ...row, minHeight: 44 }}>
        <Volume2 color={c.accent} size={20} />
        <T color={c.accent} bold>
          Play Japanese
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
  return (
    <Panel>
      <Label>
        {entry.level} Â· {entry.subject.toUpperCase()}
      </Label>
      <T display size={54}>
        {entry.term}
      </T>
      {entry.subject === "Kanji" && <StrokeDiagram key={entry.term} character={entry.term} readings={readings} />}
      {entry.subject !== "Kanji" && readings && <T color={c.muted}>{entry.reading}</T>}
      {entry.subject !== "Kanji" && <T display size={27}>{entry.meaning}</T>}
      {!!entry.example && <>
        <View style={{ height: 1, backgroundColor: c.line }} />
        <Label>IN A SENTENCE</Label>
        <T size={21}>{entry.example}</T>
        {!!entry.translation && <T color={c.muted}>{entry.translation}</T>}
        <AudioButton speed={speed} text={entry.example} />
      </>}
      <Button
        title={learned ? "Mark as learning" : "Mark as learned"}
        onPress={toggle}
      />
    </Panel>
  );
}
export function Practice({
  level,
  start,
  openSkill,
  learningActions,
}: {
  level: Level;
  start: (
    subjects: PracticeSubject[],
    levels: Level[],
    count: number,
    seconds: number,
  ) => void;
  openSkill: (skill: PracticeSkill) => void;
  learningActions: React.ReactNode;
}) {
  const [selectedLevels, setSelectedLevels] = useState<Level[]>([level]);
  const [selectedSubjects, setSelectedSubjects] = useState<PracticeSubject[]>(["Kanji"]);
  const [count, setCount] = useState(10);
  const [countInput, setCountInput] = useState("10");
  const [seconds, setSeconds] = useState("20s");
  const validCount =
    /^\d+$/.test(countInput) &&
    Number(countInput) >= 5 &&
    Number(countInput) <= 100;
  const c = useTheme();
  const toggleLevel = (target: Level) => {
    setSelectedLevels((current) =>
      current.includes(target)
        ? current.length === 1
          ? current
          : current.filter((item) => item !== target)
        : levels.filter((item) => current.includes(item) || item === target),
    );
  };
  return (
    <View style={{ gap: 18 }}>
      <View style={{ ...row, flexWrap: "wrap" }}>
        {(["Reading", "Listening"] as const).map(skill => {
          const Icon = skill === "Reading" ? BookOpen : Headphones;
          return (
            <Tap key={skill} onPress={() => openSkill(skill)} style={{ ...row, flex: 1, minWidth: 140, minHeight: 48, padding: 10, backgroundColor: c.surface, borderRadius: 10, borderWidth: 1, borderColor: c.line }}>
              <Icon size={17} color={c.accent} />
              <T bold style={{ flex: 1 }}>{skill} practice</T>
            </Tap>
          );
        })}
      </View>
      {learningActions}
      <Panel>
        <View style={{ gap: 4 }}>
          <Label>KNOWLEDGE PRACTICE</Label>
          <T display size={25}>
            What will you study?
          </T>
          <T size={13} color={c.muted}>Choose one or more subjects.</T>
        </View>
        <View style={{ ...row, flexWrap: "wrap" }}>
          {practiceSubjects.map((item) => {
            const active = selectedSubjects.includes(item);
            return (
              <Tap
                key={item}
                selected={active}
                onPress={() => setSelectedSubjects(current => practiceSubjects.filter(subject =>
                  subject === item ? !current.includes(item) : current.includes(subject),
                ))}
                style={{
                  flexGrow: 1,
                  minWidth: 92,
                  minHeight: 48,
                  justifyContent: "center",
                  alignItems: "center",
                  paddingHorizontal: 12,
                  backgroundColor: active ? c.green : c.bg,
                  borderRadius: 10,
                  borderWidth: 1,
                  borderColor: active ? c.green : c.line,
                }}
              >
                <T bold color={active ? "#F4EBD3" : c.ink}>
                  {item}
                </T>
              </Tap>
            );
          })}
        </View>
      </Panel>
      <Panel>
        <View style={{ gap: 4 }}>
          <Label>JLPT LEVELS</Label>
          <T size={13} color={c.muted}>
            Choose one or more levels.
          </T>
        </View>
        <View style={{ ...row, flexWrap: "wrap" }}>
          {levels.map((item) => {
            const active = selectedLevels.includes(item);
            return (
              <Tap
                key={item}
                selected={active}
                onPress={() => toggleLevel(item)}
                style={{
                  minWidth: 52,
                  minHeight: 44,
                  justifyContent: "center",
                  alignItems: "center",
                  backgroundColor: active ? c.wash : c.bg,
                  borderRadius: 9,
                  borderWidth: 1,
                  borderColor: active ? c.accent : c.line,
                }}
              >
                <T bold color={active ? c.accent : c.muted}>
                  {item}
                </T>
              </Tap>
            );
          })}
        </View>
      </Panel>
      <Panel>
        <Label>SESSION SETTINGS</Label>
        <View style={{ gap: 4 }}>
          <View style={{ ...between }}>
            <T bold>Number of questions</T>
            <TextInput
              accessibilityLabel="Enter number of questions, from 5 to 100"
              keyboardType="number-pad"
              value={countInput}
              onChangeText={(value) => {
                const digits = value.replace(/\D/g, "");
                setCountInput(digits);
                const next = Number(digits);
                if (digits && next >= 5 && next <= 100) setCount(next);
              }}
              onBlur={() => {
                const next = Math.min(
                  100,
                  Math.max(5, Number(countInput) || 5),
                );
                setCount(next);
                setCountInput(String(next));
              }}
              selectTextOnFocus
              style={{
                minWidth: 62,
                paddingHorizontal: 9,
                paddingVertical: 5,
                borderWidth: 1,
                borderColor: validCount ? c.line : c.accent,
                borderRadius: 8,
                color: c.ink,
                backgroundColor: c.bg,
                textAlign: "center",
                fontSize: 18,
                fontWeight: "700",
              }}
            />
          </View>
          <Slider
            accessibilityLabel="Number of questions"
            minimumValue={5}
            maximumValue={100}
            step={1}
            value={count}
            onValueChange={(value) => {
              const next = Math.round(value);
              setCount(next);
              setCountInput(String(next));
            }}
            minimumTrackTintColor={c.accent}
            maximumTrackTintColor={c.line}
            thumbTintColor={c.green}
            style={{ width: "100%", height: 36 }}
          />
          <View style={between}>
            <T size={12} color={c.muted}>
              5 questions
            </T>
            <T size={12} color={c.muted}>
              100 questions
            </T>
          </View>
          {!validCount && (
            <T size={12} color={c.accent}>
              Enter a number from 5 to 100.
            </T>
          )}
        </View>
        <View style={{ gap: 8 }}>
          <T bold>Time per question</T>
          <Chips
            items={["Off", "10s", "20s", "30s"]}
            value={seconds}
            choose={setSeconds}
          />
          <T size={12} color={c.muted}>
            {seconds === "Off"
              ? "No timer"
              : `${seconds.replace("s", "")} seconds for each answer`}
          </T>
        </View>
        <Button
          title="Start practice"
          disabled={!validCount || !selectedSubjects.length}
          onPress={() =>
            start(
              selectedSubjects,
              selectedLevels,
              count,
              seconds === "Off" ? 0 : Number(seconds.replace("s", "")),
            )
          }
        />
      </Panel>
    </View>
  );
}
export function PracticeSkillScreen({ skill }: { skill: PracticeSkill }) {
  const c = useTheme();
  return (
    <Panel>
      <T display size={25}>{skill === "Reading" ? "Reading passages" : "Listening exercises"}</T>
      <T color={c.muted}>
        {skill === "Reading" ? "Passages and comprehension questions are coming soon." : "Audio clips and comprehension questions are coming soon."}
      </T>
    </Panel>
  );
}
export function Quiz({
  readAloud, speed, plan, timeLimit, examMinutes = mockMinutes, complete, token, exit, stay, next,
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
  next: () => void;
}) {
  const c = useTheme();
  const [deck, setDeck] = useState<LearningDeck>();
  const [answers, setAnswers] = useState<LearningAnswer[]>([]);
  const [choice, setChoice] = useState<LearningAnswer>(null);
  const [remaining, setRemaining] = useState(timeLimit);
  const [assessmentTime, setAssessmentTime] = useState(examMinutes * 60);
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
      if (plan.mode === "mock") deadline.current = started.current + examMinutes * 60_000;
      setDeck(result);
    }).catch(reason => {
      if (!controller.signal.aborted) setError(reason instanceof Error ? reason.message : "Questions could not be loaded.");
    }).finally(() => {
      if (!controller.signal.aborted) setLoading(false);
    });
    return () => controller.abort();
  }, [plan, attempt, examMinutes]);

  useEffect(() => () => submission.current?.abort(), []);

  const total = deck?.questions.length ?? 0;
  const q = deck?.questions[answers.length];
  const isMock = plan.mode === "mock";
  const mockExpired = isMock && assessmentTime === 0;
  const timedOut = timeLimit > 0 && remaining === 0;
  const order = Array.isArray(choice) ? choice : [];
  const hasAnswer = q?.format === "order" ? order.length === q.options.length : typeof choice === "string" && !!choice.trim();
  useEffect(() => {
    if (!q || remaining === 0 || exit || grading) return;
    const timer = setTimeout(() => setRemaining(value => value - 1), 1000);
    return () => clearTimeout(timer);
  }, [q, remaining, exit, grading]);

  useEffect(() => {
    if (!isMock || !deck?.questions.length) return;
    const tick = () => setAssessmentTime(Math.max(0, Math.ceil((deadline.current - Date.now()) / 1000)));
    const timer = setInterval(tick, 250);
    const app = AppState.addEventListener("change", state => { if (state === "active") tick(); });
    return () => { clearInterval(timer); app.remove(); };
  }, [deck, isMock]);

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
    const finishedAt = deadline.current ? Math.min(deadline.current, Date.now()) : Date.now();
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
        mode: plan.subjects.length === 1 ? plan.subjects[0] : "Mixed",
        subjects: plan.subjects,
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
  }, [answers, choice, complete, deck, plan, token]);

  useEffect(() => {
    if (!mockExpired || submittedOnExpiry.current) return;
    submittedOnExpiry.current = true;
    void submit();
  }, [mockExpired, submit]);

  function updateChoice(value: LearningAnswer) {
    if (grading || timedOut || (isMock && Date.now() >= deadline.current)) return;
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
    setRemaining(timeLimit);
    setError("");
    next();
  }

  return (
    <View style={{ gap: 14 }}>
      {loading ? <LoadingScene label="Preparing your questions…" /> : !q ? (
        <Panel>
          <T>{error || "No questions are available for these subjects and levels yet."}</T>
          {!!error && <Button title="Try again" onPress={() => retry(value => value + 1)} />}
        </Panel>
      ) : <Panel>
        {q.section && <T bold>{q.section} · Section {mockSections.indexOf(q.section) + 1} of {mockSections.length}</T>}
        <Label>{exerciseLabels[q.type]} · {q.level} · QUESTION {answers.length + 1} OF {total}</Label>
        <Meter value={(100 * answers.length) / total} />
        {isMock && <T size={14} bold color={assessmentTime < 60 ? c.accent : c.muted}>
          {mockExpired ? "Time’s up" : `${Math.floor(assessmentTime / 60)}:${String(assessmentTime % 60).padStart(2, "0")} remaining`}
        </T>}
        {timeLimit > 0 && <T size={13} bold color={remaining <= 5 ? c.accent : c.muted}>{timedOut ? "Time’s up" : remaining + "s left"}</T>}
        {q.passage && <T size={19} style={{ padding: 14, borderRadius: 9, backgroundColor: c.rail }}>{q.passage}</T>}
        <T display size={28}>{q.prompt}</T>
        <QuestionInput key={q.id} question={q} choice={choice} update={updateChoice} disabled={timedOut || mockExpired || grading} />
        {!exit && !!error && <T size={13} color={c.accent}>{error}</T>}
        {grading && !exit && <LoadingSpinner label="Submitting your answers…" />}
        <Button
          title={grading ? "Submitting…" : answers.length + 1 === total || mockExpired ? "Submit quiz" : "Next question"}
          disabled={grading || (!hasAnswer && !timedOut && !mockExpired)}
          onPress={() => advance()}
        />
        {isMock && !mockExpired && !hasAnswer && answers.length + 1 < total && (
          <Button title="Skip question" plain disabled={grading} onPress={() => advance(true)} />
        )}
        {!mockExpired && (answers.length + 1 < total || (!hasAnswer && !timedOut)) && (
          <Button title="Submit early" plain disabled={grading} onPress={() => { void submit(); }} />
        )}
      </Panel>}
      {exit && (
        <Modal transparent animationType="fade" onRequestClose={stay}>
          <View style={{ flex: 1, justifyContent: "center", padding: 24, backgroundColor: "rgba(0,0,0,0.55)" }}>
            <Panel>
              <T display size={25}>End this quiz?</T>
              <T color={c.muted}>Submit now to see your score. Unanswered questions count toward the total.</T>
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
function QuestionInput({ question, choice, update, disabled }: {
  question: LearningQuestion;
  choice: LearningAnswer;
  update: (answer: LearningAnswer) => void;
  disabled: boolean;
}) {
  const c = useTheme();
  if (question.format === "kana") return <TextInput
    accessibilityLabel="Answer in kana"
    placeholder="Enter kana"
    placeholderTextColor={c.muted}
    value={typeof choice === "string" ? choice : ""}
    onChangeText={update}
    autoCapitalize="none"
    autoCorrect={false}
    maxLength={100}
    editable={!disabled}
    style={{ minHeight: 52, padding: 12, fontSize: 20, color: c.ink, backgroundColor: c.bg, borderWidth: 1, borderColor: c.line, borderRadius: 9 }}
  />;

  if (question.format === "order") {
    const order = Array.isArray(choice) ? choice : [];
    const tiles = question.options.filter(option => !order.includes(option.id));
    return <View style={{ gap: 12 }}>
      <T size={13} color={c.muted}>Tap the parts in order. Tap a placed part to remove it.</T>
      <View style={{ ...row, flexWrap: "wrap", minHeight: 60, padding: 8, backgroundColor: c.bg, borderRadius: 9, borderColor: c.line, borderWidth: 1 }}>
        {order.map(id => {
          const tile = question.options.find(option => option.id === id)!;
          return <Tap key={id} label={`Remove ${tile.text}`} disabled={disabled} onPress={() => update(order.filter(item => item !== id))} style={{ backgroundColor: c.wash, padding: 10, minHeight: 44, borderRadius: 8 }}>
            <T bold>{tile.text}</T>
          </Tap>;
        })}
      </View>
      <View style={{ ...row, flexWrap: "wrap" }}>
        {tiles.map(tile => <Tap key={tile.id} disabled={disabled} onPress={() => update([...order, tile.id])} style={{ backgroundColor: c.rail, padding: 10, minHeight: 44, borderRadius: 8 }}>
          <T bold>{tile.text}</T>
        </Tap>)}
      </View>
    </View>;
  }

  return question.options.map((option, i) => <Tap key={option.id} selected={option.id === choice} disabled={disabled}
    onPress={() => update(option.id)} style={{ ...row, padding: 14, minHeight: 52, borderWidth: 1, borderRadius: 9,
      borderColor: option.id === choice ? c.accent : c.line, backgroundColor: option.id === choice ? c.wash : c.bg }}>
    <T size={13} color={c.muted}>{String.fromCharCode(65 + i)}</T>
    <T style={{ flex: 1 }}>{option.text}</T>
  </Tap>);
}

export function Result({ session, cards, addReview }: { session: Session; cards: ReviewCards; addReview: (question: Question) => void }) {
  const c = useTheme();
  const [mistakesOnly, setMistakesOnly] = useState(false);
  const answered = session.answers.filter(answer => !!answer.choice).length;
  const correct = score(session);
  const visible = mistakesOnly ? session.answers.filter(answer => !isCorrect(answer)) : session.answers;
  return (
    <Panel>
      <Label>
        {(session.levels || [session.level]).join(" + ")} · {sessionTitle(session).toUpperCase()}
      </Label>
      <T display size={38}>
        {correct} / {session.answers.length} correct
      </T>
      {answered < session.answers.length && <T color={c.muted}>{answered} of {session.answers.length} answered</T>}
      <T color={c.muted}>
        {new Date(session.time).toLocaleDateString()} · {session.seconds}s of
        practice
      </T>
      {session.activity === "mock" && <View style={{ gap: 8 }}>
        <Label>SECTION SCORES</Label>
        {mockSections.map(section => {
          const answers = session.answers.filter(answer => answer.question.section === section);
          return <View key={section} style={between}>
            <T>{section}</T><T bold>{answers.filter(isCorrect).length} / {answers.length}</T>
          </View>;
        })}
      </View>}
      {correct < session.answers.length && <Button plain title={mistakesOnly ? "Show all answers" : "Review missed questions"} onPress={() => setMistakesOnly(value => !value)} />}
      {visible.map(a => {
        const key = reviewKey(a.question);
        return (
        <View
          key={a.question.id}
          style={{
            paddingTop: 12,
            gap: 5,
            borderTopWidth: 1,
            borderColor: c.line,
          }}
        >
          <T bold>{a.question.audio || a.question.prompt}</T>
          {!!a.question.passage && <T color={c.muted}>{a.question.passage}</T>}
          <T>{a.choice ? `${isCorrect(a) ? "Correct" : "Your answer"} · ${a.choice}` : "Unanswered"}</T>
          {!isCorrect(a) && (
            <T color={c.accent}>Correct answer · {a.question.answer}</T>
          )}
          {!!a.question.explanation && <T color={c.muted}>{a.question.explanation}</T>}
          {key && (cards[key]
            ? <T size={13} color={c.muted}>In review queue</T>
            : <Button title="Add to spaced review" plain onPress={() => addReview(a.question)} />)}
        </View>
        );
      })}
    </Panel>
  );
}
