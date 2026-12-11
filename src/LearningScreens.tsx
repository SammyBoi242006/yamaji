import React, { useEffect, useState } from "react";
import { AppState, View } from "react-native";
import type { Grade } from "ts-fsrs";
import { exerciseLabels, mockMinutes, mockQuestionCount, mockSections } from "../supabase/functions/_shared/learning";
import { formatInterval, reviewIntervals, reviewRatings, type ReviewCards, type WeakItem } from "./learningProgress";
import { levels, type Level } from "./study";
import { Button, Chips, Item, Label, Panel, T, Tap, row, useTheme } from "./ui";

function useReviewTime() {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const refresh = () => setNow(Date.now());
    const timer = setInterval(refresh, 10_000);
    const app = AppState.addEventListener("change", state => { if (state === "active") refresh(); });
    return () => { clearInterval(timer); app.remove(); };
  }, []);
  return now;
}

export function LearningActions({ cards, review, focus, mock }: {
  cards: ReviewCards; review: () => void; focus: () => void; mock: () => void;
}) {
  const now = useReviewTime();
  const due = Object.values(cards).filter(card => card.schedule.due <= now).length;
  return <Panel>
    <Item title="Spaced review" info={due ? `${due} ${due === 1 ? "card" : "cards"} due` : "Review queue and upcoming cards"} onPress={review} />
    <Item title="Focused practice" info="Revisit questions you’ve missed" onPress={focus} />
    <Item title="Mock test" info={`${mockQuestionCount} questions · ${mockMinutes} minutes · 3 sections`} onPress={mock} />
  </Panel>;
}

export function StudyQueue({ cards, rate }: { cards: ReviewCards; rate: (key: string, rating: Grade) => void }) {
  const c = useTheme();
  const now = useReviewTime();
  const [revealed, reveal] = useState<string | null>(null);
  const sorted = Object.entries(cards).sort(([, a], [, b]) => a.schedule.due - b.schedule.due);
  const dueCount = sorted.filter(([, card]) => card.schedule.due <= now).length;
  if (!dueCount) return <Panel>
    <T display size={26}>{sorted.length ? "You’re caught up" : "Your review queue is empty"}</T>
    <T color={c.muted}>{sorted.length
      ? `Next review ${new Date(sorted[0][1].schedule.due).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}`
      : "Missed quiz answers appear here. You can also add cards from a session review."}</T>
  </Panel>;

  const [key, card] = sorted[0];
  const { question } = card;
  const intervals = revealed === key ? reviewIntervals(card, now) : null;
  return <Panel>
    <Label>{dueCount} DUE · {question.type ? exerciseLabels[question.type] : question.subject} · {question.level}</Label>
    {question.passage && <T size={19}>{question.passage}</T>}
    <T display size={26}>{question.prompt}</T>
    {intervals ? <>
      <T bold size={21}>{question.answer}</T>
      {!!question.explanation && <T color={c.muted}>{question.explanation}</T>}
      <T bold>How well did you remember?</T>
      <View style={{ ...row, flexWrap: "wrap" }}>
        {reviewRatings.map(({ label, value }) => {
          const interval = formatInterval(intervals[value].card.due.getTime() - now);
          return <Tap key={value} label={`${label}, next review in ${interval}`} onPress={() => { rate(key, value); reveal(null); }} style={{ flexGrow: 1, minWidth: 72, minHeight: 52, justifyContent: "center", alignItems: "center", gap: 4, padding: 8, borderRadius: 9, backgroundColor: c.rail }}>
            <T bold>{label}</T><T size={13} color={c.muted}>{interval}</T>
          </Tap>;
        })}
      </View>
    </> : <Button title="Show answer" onPress={() => reveal(key)} />}
  </Panel>;
}

export function FocusSetup({ items, start }: { items: WeakItem[]; start: () => void }) {
  const c = useTheme();
  return <Panel>
    {!items.length ? <T color={c.muted}>Complete a practice session to see which questions need another look.</T> : <>
      {items.slice(0, 6).map(item => <View key={`${item.type}:${item.itemKey}`} style={{ paddingVertical: 9, gap: 4, borderBottomWidth: 1, borderColor: c.line }}>
        <T bold>{item.term}</T>
        <T size={13} color={c.muted}>{item.level} · {exerciseLabels[item.type]} · {item.misses} missed in {item.attempts} {item.attempts === 1 ? "attempt" : "attempts"}</T>
      </View>)}
      <Button title="Start focused practice" onPress={start} />
    </>}
  </Panel>;
}

export function AssessmentSetup({ kind, level, start }: { kind: "reading" | "mock"; level: Level; start: (selected: Level, minutes: number) => void }) {
  const c = useTheme();
  const [selected, select] = useState(level);
  const [minutes, setMinutes] = useState(String(mockMinutes));
  return <Panel>
    <T color={c.muted}>{kind === "mock"
      ? `${mockQuestionCount} questions. The timer runs across all sections, and answers appear after submission.`
      : "Read short Japanese passages and answer comprehension questions."}</T>
    {kind === "mock" && <View style={{ gap: 6 }}>{mockSections.map(section => <T key={section} bold>{section}</T>)}</View>}
    <Label>JLPT LEVEL</Label>
    <Chips items={levels} value={selected} choose={select} />
    {kind === "mock" && <><Label>TIME LIMIT IN MINUTES</Label><Chips items={["10", "15", "20", "30"]} value={minutes} choose={setMinutes} /></>}
    <Button title={kind === "mock" ? "Start mock test" : "Start reading practice"} onPress={() => start(selected, Number(minutes))} />
  </Panel>;
}
