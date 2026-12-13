import React, { useState } from "react";
import { Pressable, View } from "react-native";
import Svg, { Line } from "react-native-svg";
import ChevronLeft from "lucide-react-native/icons/chevron-left";
import ChevronRight from "lucide-react-native/icons/chevron-right";
import type { LessonBlock, LessonKind, TeachingExample } from "../../supabase/functions/_shared/course";
import type { JapaneseAudio, PlaybackRate } from "../../supabase/functions/_shared/smart";
import { CourseAudio } from "../CourseAudio";
import { SpeakingPractice } from "../SpeakingPractice";
import { DialoguePlaybackPanel } from "../DialoguePlaybackPanel";
import { StrokeSequence } from "../StrokeDiagram";
import kanaStrokes from "../kana-strokes.json";
import { T, between, row, Tap } from "../ui";
import { ActivityInstruction, JapaneseText, LessonAction, LessonPanel, useLessonColors } from "./LessonUI";

type Blocks = { [Block in LessonBlock as Block["kind"]]: Block };
type Settings = { readings: boolean; rate: PlaybackRate; autoplay: boolean; enabled: boolean; lessonKind?: LessonKind };
type Props<K extends keyof Blocks> = Settings & { content: Blocks[K] };

const lessonLabels: Record<LessonKind, string> = { writing: "Writing systems", grammar: "Grammar", vocabulary: "Vocabulary",
  kanji: "Kanji", reading: "Reading", listening: "Listening", application: "In context" };

function pronunciationSource(audio: string | JapaneseAudio, speechText?: string): JapaneseAudio {
  return typeof audio === "string" ? { source: "device", script: speechText ?? audio } : audio;
}

function Pronunciation({ script, speechText, rate, autoplay, enabled }: { script: string | JapaneseAudio; speechText?: string } & Pick<Settings, "rate" | "autoplay" | "enabled">) {
  const preferred = pronunciationSource(script, speechText);
  const audio = preferred.source !== "device" && speechText
    ? { source: "instruction" as const, preferred, fallback: { source: "device" as const, script: speechText } } : preferred;
  return <CourseAudio audio={audio} initialRate={rate} autoplay={autoplay} enabled={enabled} fixedRate={rate} centered label="Pronounce" />;
}

function Kana({ content, readings, rate, autoplay, enabled }: Props<"kana">) {
  const c = useLessonColors();
  const [selected, select] = useState(0);
  const [strokes, showStrokes] = useState(false);
  const current = content.characters[selected];
  if (!current) return <Unavailable />;
  const start = Math.floor(selected / 5) * 5;
  const examples = content.examples?.filter(entry => entry.glyph === current.glyph);
  const paths = (kanaStrokes as Record<string, string[]>)[current.glyph];
  function choose(index: number) { select(index); showStrokes(false); }
  return <>
    <ActivityInstruction label="Discover · Kana" title={content.title} />
    <LessonPanel style={{ alignItems: "center", paddingVertical: 17 }}>
      <T size={13} color={c.muted}>{/^[ァ-ヶ]+$/.test(current.glyph) ? "Katakana" : "Hiragana"}</T>
      <View style={{ width: "100%", minHeight: 159, paddingVertical: 10, alignItems: "center", justifyContent: "center" }}>
        <View pointerEvents="none" importantForAccessibility="no-hide-descendants" accessibilityElementsHidden
          style={{ position: "absolute", width: 146, height: 124 }}>
          <Svg width={146} height={124}><Line x1={0} y1={62} x2={146} y2={62} stroke={c.selection} opacity={0.38} strokeDasharray="4 6" />
            <Line x1={73} y1={0} x2={73} y2={124} stroke={c.selection} opacity={0.38} strokeDasharray="4 6" /></Svg>
        </View>
        <JapaneseText content={current.glyph} size={82} centered />
      </View>
      {(readings || content.showReading) && <T bold size={23} color={c.muted}>{current.reading}</T>}
      <Pronunciation script={current.audio ?? current.glyph} speechText={current.glyph} rate={rate} autoplay={autoplay} enabled={enabled} />
    </LessonPanel>
    <T size={16} style={{ lineHeight: 24 }}>{current.note ?? content.focus}</T>
    {!!examples?.length && examples.map(example => <LessonPanel key={example.word}>
      <T size={13} color={c.muted}>Read it in a word</T><JapaneseText content={example.word} size={24} /><T>{example.meaning}</T>
      <Pronunciation script={example.audio ?? example.word} rate={rate} autoplay={false} enabled={enabled} />
    </LessonPanel>)}
    {content.characters.length > 1 && <View style={{ ...between, flexWrap: "wrap", columnGap: 5, rowGap: 5 }}>
      {content.characters.length > 5 && <KanaArrow label="Previous kana" back disabled={selected === 0} press={() => choose(selected - 1)} />}
      {content.characters.slice(start, start + 5).map((item, i) => <Pressable key={item.glyph} accessibilityRole="button"
        accessibilityLabel={item.glyph} accessibilityState={{ selected: selected === start + i }} onPress={() => choose(start + i)}
        style={({ pressed }) => ({ backgroundColor: selected === start + i ? c.selected : c.raised, flexGrow: 1, minWidth: 44, minHeight: 44,
          opacity: pressed ? 0.72 : 1, paddingHorizontal: 4, alignItems: "center", justifyContent: "center", borderRadius: 8 })}>
        <T size={19} bold={selected === start + i}>{item.glyph}</T>
      </Pressable>)}
      {content.characters.length > 5 && <KanaArrow label="Next kana" disabled={selected === content.characters.length - 1} press={() => choose(selected + 1)} />}
    </View>}
    {!!paths && <LessonAction secondary title={strokes ? "Hide stroke order" : "Show stroke order"} press={() => showStrokes(value => !value)} />}
    {strokes && paths && <StrokeSequence key={current.glyph} character={current.glyph} paths={paths} />}
  </>;
}

function KanaArrow({ label, press, back, disabled }: { label: string; press: () => void; back?: boolean; disabled: boolean }) {
  const c = useLessonColors();
  const Icon = back ? ChevronLeft : ChevronRight;
  return <Pressable onPress={press} disabled={disabled} accessibilityRole="button" accessibilityLabel={label}
    accessibilityState={{ disabled }} style={{ minWidth: 44, minHeight: 44, justifyContent: "center", alignItems: "center", opacity: disabled ? 0.35 : 1 }}>
    <Icon color={c.ink} size={21} />
  </Pressable>;
}

function Note({ content, lessonKind }: Props<"explanation">) {
  return <ActivityInstruction label={(content.kind === "contrast" ? "Compare" : "Discover") + (lessonKind ? " · " + lessonLabels[lessonKind] : "")}
    title={content.title} instruction={content.text} />;
}

function Table({ content }: Props<"table">) {
  const c = useLessonColors();
  return <>
    <ActivityInstruction label="Compare · Forms" title={content.title} />
    <LessonPanel>{[content.headers, ...content.rows].map((cells, i) =>
      <View key={i} style={{ flexDirection: "row", gap: 7, borderTopWidth: i ? 1 : 0, borderColor: c.line, paddingTop: i ? 7 : 0 }}>
        {cells.map((cell, j) => <View key={j} style={{ flex: 1 }}><T size={i ? 15 : 13} bold={!i} style={{ textAlign: "center" }}>{cell}</T></View>)}
      </View>)}</LessonPanel>
  </>;
}

function WorkedExample({ example, readings, rate, autoplay, enabled, breakdown }: { example: TeachingExample; breakdown?: boolean } & Settings) {
  const c = useLessonColors();
  const [selected, select] = useState<number>();
  const notes = example.segments.flatMap((entry, i) => entry.note ? [{ ...entry, index: i }] : []);
  const note = selected === undefined ? undefined : example.segments[selected]?.note;
  return <LessonPanel>
    <JapaneseText content={example.segments} readings={readings} size={29} inspect={breakdown ? select : undefined} selected={selected} />
    <T color={c.muted} size={16}>{example.translation}</T>
    {breakdown && !!notes.length && <View style={{ borderTopWidth: 1, paddingTop: 9, borderColor: c.line, gap: 7 }}>
      {note ? <View accessibilityLiveRegion="polite"><T bold>{example.segments[selected!].text} · {note}</T></View>
        : <T color={c.muted} size={13}>Tap a highlighted or annotated part to inspect the sentence.</T>}
      {notes.map(entry => <View key={entry.index} style={{ ...between, alignItems: "flex-start" }}>
        <T bold style={{ flexShrink: 1 }}>{entry.text}</T><T color={c.muted} size={14} style={{ flex: 1, textAlign: "right" }}>{entry.note}</T>
      </View>)}
    </View>}
    {!!example.audio && <Pronunciation script={example.audio} speechText={typeof example.audio === "string" ? undefined : example.segments.map(part => part.text).join("")}
      rate={rate} autoplay={autoplay} enabled={enabled} />}
  </LessonPanel>;
}

function Topic({ content, ...settings }: Props<"vocabulary">) {
  const c = useLessonColors();
  return <>
    <ActivityInstruction label={content.kind === "kanji" ? "Discover · Kanji" : "Discover · Vocabulary"} title={content.title} />
    <LessonPanel style={{ alignItems: "center", paddingVertical: 17 }}>
      <JapaneseText content={[content.term]} readings={settings.readings || !!content.breakdown} size={content.kind === "kanji" ? 67 : 49} centered />
      <T size={19} color={c.muted}>{content.meaning}</T>
      {!!content.audio && <Pronunciation script={content.audio} speechText={content.speechText ?? content.term.reading} {...settings} />}
    </LessonPanel>
    {!!content.note && <T size={16}>{content.note}</T>}
    {!!content.breakdown && <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
      {content.breakdown.map((card, index) => <SoundCard key={index} card={card} {...settings} />)}
    </View>}
    {!!content.example && <WorkedExample example={content.example} {...settings} autoplay={false} />}
  </>;
}

function SoundCard({ card, rate, enabled }: Pick<Settings, "rate" | "enabled"> & { card: Blocks["sound-comparison"]["cards"][number] }) {
  const c = useLessonColors();
  return <LessonPanel style={{ minWidth: 96, flex: 1, alignItems: "center" }}>
    <JapaneseText content={card.text} size={32} centered />
    <T color={c.muted}>{card.reading}</T>
    <CourseAudio audio={card.audio} label={"Play " + card.text} enabled={enabled} initialRate={rate} fixedRate={rate} centered />
  </LessonPanel>;
}

function SoundComparison({ content, rate, enabled }: Props<"sound-comparison">) {
  return <>
    <ActivityInstruction label="Compare · Sounds" title={content.title} instruction={content.focus} />
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
      {content.cards.map((card, index) => <View key={index} style={{ flexBasis: content.cards.length === 10 ? "46%" : "29%", flexGrow: 1 }}>
        <SoundCard card={card} rate={rate} enabled={enabled} />
      </View>)}
    </View>
  </>;
}

function WordScene({ content }: Props<"word-scene">) {
  const c = useLessonColors();
  const [index, selectPlace] = useState(0);
  const [response, selectLabel] = useState<string>();
  const place = content.places[index];
  if (content.referenceOnly) return <>
    <ActivityInstruction label="Read · In context" title={content.title} instruction={content.text} />
    <LessonPanel>
      {content.places.map(item => <View key={item.label} style={{ ...row, minHeight: 36, justifyContent: "space-between" }}>
        <JapaneseText content={item.label} size={23} />
        {!!item.meaning && <T color={c.muted}>{item.meaning}</T>}
      </View>)}
    </LessonPanel>
  </>;
  if (!place) return <ActivityInstruction label="Practise · In context" title={content.title} instruction="You matched the three labels." />;
  const correct = response === place.label;
  return <>
    <ActivityInstruction label="Practise · In context" title={content.title} instruction={content.text} />
    <LessonPanel><T bold>{place.meaning}</T>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        {content.places.map(({ label }) => <Tap key={label} label={label} onPress={() => selectLabel(label)} selected={label === response}
          style={{ minWidth: 54, minHeight: 48, alignItems: "center", justifyContent: "center", backgroundColor: label === response ? c.selected : c.surface }}>
          <JapaneseText content={label} size={23} />
        </Tap>)}
      </View>
      {response && <View accessibilityLiveRegion="polite"><T>{correct ? "Correct. " + response + " fits here."
        : response + " is for " + content.places.find(item => item.label === response)!.meaning.toLowerCase() + ". Try another label."}</T></View>}
      {correct && <LessonAction secondary title={index === content.places.length - 1 ? "Finish matching" : "Next place"} press={() => {
        selectPlace(index + 1); selectLabel(undefined);
      }} />}
    </LessonPanel>
  </>;
}

function Grammar({ content, ...settings }: Props<"grammar">) {
  const c = useLessonColors();
  return <>
    <ActivityInstruction label="Understand · Grammar" title={content.title} instruction={content.explanation} />
    <T bold size={17} color={c.positive}>{content.pattern}</T>
    <WorkedExample example={content.example} breakdown {...settings} />
    {!!content.contrast && <View style={{ gap: 8 }}><T color={c.muted} size={13}>Compare the pattern</T>
      <JapaneseText content={content.contrast.segments} readings={settings.readings} size={25} />
      <T>{content.contrast.translation}</T>
    </View>}
  </>;
}

function Conjugation({ content, readings }: Props<"conjugation">) {
  const c = useLessonColors();
  return <>
    <ActivityInstruction label="Understand · Conjugation" title={content.title} instruction={content.explanation} />
    {content.forms.map((form, i) => <LessonPanel key={i}>
      <View style={{ ...row, flexWrap: "wrap" }}><JapaneseText content={form.before} size={22} />
        <T size={20} color={c.muted}>→</T><JapaneseText content={form.after} readings={readings} size={24} />
      </View>
      <T color={c.muted}>{form.label}</T>
    </LessonPanel>)}
  </>;
}

function Example({ content, readings, enabled, rate, autoplay }: Props<"example">) {
  const [transcript, showTranscript] = useState(false);
  const c = useLessonColors();
  const optional = content.kind === "listening" || content.kind === "speaking";
  const hasText = content.kind !== "listening" || transcript;
  return <>
    <ActivityInstruction label={content.kind === "dialogue" ? "Read · Dialogue" : content.kind === "passage" ? "Read · Passage"
      : content.kind === "listening" ? "Listen · Optional practice" : content.kind === "speaking" ? "Speak · Optional practice" : "Discover · Example"} title={content.title} />
    <LessonPanel>
      {hasText && <>
        <JapaneseText content={content.japanese} size={content.kind === "passage" ? 23 : 28} />
        {readings && !!content.reading && <T color={c.muted}>{content.reading}</T>}
        <T color={c.muted} size={16}>{content.english}</T>
      </>}
      {content.dialogue ? <DialoguePlaybackPanel dialogue={content.dialogue} whole={content.audio ? pronunciationSource(content.audio, content.speechText) : undefined}
        enabled={enabled} rate={rate} interactive />
        : content.audio ? (content.kind === "speaking" ? <SpeakingPractice audio={pronunciationSource(content.audio, content.speechText)} enabled={enabled} initialRate={rate} />
        : <CourseAudio audio={pronunciationSource(content.audio, content.speechText)} enabled={enabled} initialRate={rate} centered autoplay={!optional && autoplay} />)
        : optional && <T color={c.muted}>Audio is unavailable for this activity.</T>}
    </LessonPanel>
    {!!content.focus && <T size={16} style={{ lineHeight: 24 }}>{content.focus}</T>}
    {content.kind === "listening" && <LessonAction secondary press={() => showTranscript(value => !value)} title={transcript ? "Hide transcript" : "Show transcript"} />}
  </>;
}

function Unavailable() {
  return <ActivityInstruction label="Lesson activity" title="This activity is unavailable" instruction="You can continue to the next part of the lesson." />;
}

const teaching: { [K in keyof Blocks]: React.ComponentType<Props<K>> } = {
  kana: Kana, explanation: Note, contrast: Note, summary: Note, table: Table, example: Example, passage: Example,
  listening: Example, speaking: Example, dialogue: Example, vocabulary: Topic, kanji: Topic, grammar: Grammar, conjugation: Conjugation,
  "sound-comparison": SoundComparison, "word-scene": WordScene,
};

export function TeachingActivity(props: Settings & { content: LessonBlock }) {
  const Renderer = (Object.hasOwn(teaching, props.content.kind) ? teaching[props.content.kind] : undefined) as React.ComponentType<typeof props> | undefined;
  return Renderer ? <Renderer {...props} /> : <Unavailable />;
}
