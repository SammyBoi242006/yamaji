import React, { useState } from "react";
import { ScrollView, useWindowDimensions, View } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { Writing } from "./KanaPractice";
import { strokePoints, type Progress, type Skill } from "./kana";
import { alternatives, normalizeReading, prepareKanji, type Kanji, type StudyEntry } from "./kanjiLearning";
import { JourneySheet } from "./journey/JourneySheet";
import { useReducedMotion } from "./theme/useReducedMotion";
import { strokeOrder } from "./StrokeDiagram";
import { relatedWords } from "./libraryData";
import { LessonAction, useLessonColors } from "./lesson/LessonUI";
import { ArrangeQuestion } from "./ArrangeQuestion";
import { readingSentence } from "./tiles";
import { CharacterQuestion, Sound } from "./CharacterQuestion";
import { Instruction } from "./CharacterFrame";
import { shuffle } from "./study";
import { Label, Panel, T, Tap } from "./ui";

function KanjiInfo({ item, speed }: { item: Kanji; speed: number }) {
  const c = useLessonColors();
  const [pronunciation, selectReading] = useState(item.readings[0]);
  const radical = item.radical;
  const words = useQuery({ queryKey: ["library", "examples", item.glyph], enabled: !radical,
    queryFn: ({ signal }) => relatedWords(item.glyph, signal) });
  const example = radical ? radical.exampleWord : words.data?.find(w => w.term !== item.glyph && w.reading) ?? words.data?.find(w => w.reading);
  return <Panel style={{ gap: 8, padding: 14 }}>
    <View style={{ flexDirection: "row", alignItems: "center", gap: 14 }}>
      <T size={56}>{item.glyph}</T>
      <View style={{ flex: 1, gap: 4 }}>
        <T bold size={18}>{item.meaning}</T>
        {radical && <T>#{radical.number} · {radical.reading}</T>}
        {!!item.on && <T size={14}>On · {item.on}</T>}
        {!!item.kun && <T size={14}>Kun · {item.kun}</T>}
      </View>
    </View>
    {!radical && <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
      {item.readings.map(r => <Tap key={r} onPress={() => selectReading(r)} selected={pronunciation === r}
        style={{ padding: 9, borderRadius: 10, backgroundColor: pronunciation === r ? c.action : c.rail }}>
        <T bold={pronunciation === r} color={pronunciation === r ? c.actionInk : c.ink}>{r}</T>
      </Tap>)}
    </View>}
    <Sound item={{ sound: pronunciation }} speed={speed} heard={() => {}} />
    {radical && <>
      {!!radical.forms && <T>Other forms · {Array.from(radical.forms).join("  ")}</T>}
      <Label>EXAMPLE KANJI</Label>
      <T size={23}>{radical.linkedKanji.join("  ")}</T>
      {radical.guide !== item.glyph && <T>Practice the {radical.guide} form below.</T>}
    </>}
    {!radical && words.isFetching && !example && <T color={c.muted}>Loading example…</T>}
    {!radical && words.isError && !example && <LessonAction secondary title="Retry example" press={() => void words.refetch()} />}
    {example && <>
      <Label>{radical && example.term === item.glyph ? "KANJI READING" : "EXAMPLE WORD"}</Label>
      <T bold>{example.term} · {example.reading}</T>
      <T size={14}>{example.meaning}</T>
      <Sound item={{ sound: pronunciation }} speed={speed} word={example.reading} heard={() => {}} />
    </>}
    {radical && <T size={11} color={c.muted}>Adapted from EDRDG KANJIDIC2 and OpenJLPT · CC BY-SA 4.0</T>}
  </Panel>;
}

export function KanjiPreview({ entry, speed, close, state }: {
  entry: StudyEntry; speed: number; close: () => void; state: string;
}) {
  const reduced = useReducedMotion();
  const item = prepareKanji(entry);
  const strokes = useQuery({ ...strokeOrder(item.glyph), enabled: !item.radical });
  const lines = (item.radical?.paths ?? strokes.data?.stroke_order?.paths)?.map(path => strokePoints(path, false, true));
  return <JourneySheet title={item.glyph} eyebrow={(item.radical ? "Radical" : item.level + " Kanji") + " · " + state} close={close} reducedMotion={reduced}>
    <KanjiInfo item={item} speed={speed} />
    <Label>STROKE ORDER</Label>
    {lines?.length && lines.every(line => line.length > 1)
      ? <Writing lines={lines} trace={false} size={190} />
      : strokes.isFetching ? <T>Loading stroke order…</T>
      : <LessonAction secondary title="Retry stroke order" press={() => void strokes.refetch()} />}
  </JourneySheet>;
}


const prompts = {
  study: "Meet the kanji", write: "Trace in stroke order", read: "What does it mean?",
  listen: "Which kanji did you hear?", find: "Choose the kanji",
  recall: "Type one reading", dictation: "Type the reading you hear",
};
const radicalPrompts = {
  ...prompts, study: "Meet the radical", listen: "Which radical did you hear?",
  recall: "Type the radical’s name", find: "Which radical goes with this kanji?",
};

export function KanjiPractice({ item, pool, skill, speed, cards, next }: {
  item: Kanji; pool: Kanji[]; skill: Skill; speed: number; cards: Progress["cards"];
  next: (correct: boolean, confusion?: string) => void;
}) {
  const { width, height } = useWindowDimensions();
  const study = skill === "study", write = skill === "write";
  const audio = skill === "listen" || skill === "dictation";
  const typed = skill === "recall" || skill === "dictation";
  const evidence = cards[item.glyph].skills?.[skill];
  const sound = item.readings[(evidence?.level ?? 0) % item.readings.length];
  const [drawing, lock] = useState(false);
  const [result, mark] = useState<boolean>();
  const [choices] = useState(() => typed || study || write ? [] : shuffle([item, ...alternatives(item,
    shuffle(pool), new Set(Object.keys(cards)), audio ? sound : undefined, evidence?.confusedWith)]));
  const radical = item.radical;
  const strokes = useQuery({ ...strokeOrder(item.glyph), enabled: !radical && (study || write) });
  const paths = radical?.paths ?? strokes.data?.stroke_order?.paths;
  const lines = paths?.map(path => strokePoints(path, false, true));
  const ready = lines?.length && lines.every(line => line.length > 1);
  if (skill === "arrange") return <ArrangeQuestion parts={readingSentence(item.glyph, sound)}
    speed={speed} sound={sound} next={next} cue={`${item.glyph} (${item.meanings[0]}) is read as “${sound}”.`}/>;
  const prompt = (radical ? radicalPrompts : prompts)[skill];
  if (skill !== "study" && skill !== "write") return <CharacterQuestion
    skill={skill} speed={speed} sound={sound} prompt={prompt} glyph={item.glyph}
    cue={skill === "find" ? radical?.linkedKanji[0] ?? item.meanings[0] : item.glyph}
    hint={radical && skill === "find" ? "Meaning of the radical · " + item.meanings[0] : undefined}
    choices={choices.map(k => ({ glyph: k.glyph, text: skill === "read" ? k.meanings[0] : k.glyph }))}
    placeholder="Answer in Japanese · Kana or romaji" accepts={text => skill === "dictation" ? normalizeReading(text) === sound : item.readings.includes(normalizeReading(text))}
    explain={(text, correct) => [item.glyph, audio ? sound : skill === "recall" && correct ? normalizeReading(text) : item.readings.slice(0,3).join("、"), item.meanings[0]].join(" · ")}
    next={next} />;
  return <>
    <ScrollView scrollEnabled={!drawing} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}
      contentContainerStyle={{ flexGrow: 1, justifyContent: "center", gap: 12, paddingVertical: 6 }}>
      <Instruction skill={skill}>{prompt}</Instruction>
      {study && <KanjiInfo item={item} speed={speed} />}
      {write && <T bold>{radical?.guide ?? item.glyph}  ·  {item.meanings[0]}</T>}
      {(write || study) && (ready ?
        <Writing trace={write} lines={lines} complete={mark} lock={lock}
          size={Math.min(width - 74, write ? Math.max(182, Math.min(342, height - 445)) : 158)} />
        : strokes.isFetching ? <T>Loading stroke order…</T>
        : <LessonAction secondary title="Retry stroke order" press={() => void strokes.refetch()} />)}
    </ScrollView>
    <LessonAction title={study ? "Practice writing" : result === undefined ? "Finish tracing" : result ? "Continue" : "Continue · retry later"}
      press={() => next(study || result === true)} disabled={study ? !ready : result === undefined} />
  </>;
}
