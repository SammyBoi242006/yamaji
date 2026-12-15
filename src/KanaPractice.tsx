import React, { useRef, useState } from "react";
import { ScrollView, StyleSheet, View, useWindowDimensions, type GestureResponderEvent } from "react-native";
import Svg, { Circle, Path, Polyline } from "react-native-svg";
import { ArrangeQuestion } from "./ArrangeQuestion";
import { wordTiles } from "./tiles";
import { CharacterQuestion, Sound } from "./CharacterQuestion";
import { Instruction } from "./CharacterFrame";
import { LessonAction, useLessonColors } from "./lesson/LessonUI";
import { T, row } from "./ui";
import { shuffle } from "./study";
import { wordFor } from "./kanaExamples";
import paths from "./kana-strokes.json";
import { acceptsReading, distractors, padPoint, matchesStroke, strokePoints, type Kana, type Point, type Skill } from "./kana";

function strokes(item: Kana) {
  const source: Record<string, string[]> = paths;
  const lines = [...source[item.base]];
  if (item.glyph === "ゔ" || item.glyph === "ヴ") lines.push(...source[item.glyph === "ゔ" ? "が" : "ガ"].slice(-2));
  return lines.map(line => strokePoints(line, !!item.example));
}

const points = (line: Point[]) => line.map(p => p.x + "," + p.y).join(" ");

export function Writing({ lines, trace, size, complete, lock }: {
  lines: Point[][]; trace: boolean; size: number; complete?: (correct: boolean) => void; lock?: (drawing: boolean) => void;
}) {
  const c = useLessonColors();
  const [step, setStep] = useState(0);
  const [ink, setInk] = useState<Point[]>([]);
  const [message, setMessage] = useState("");
  const [missed, setMissed] = useState(false);
  const drawing = useRef<Point[]>([]);
  const [written, setWritten] = useState<Point[][]>([]);
  const bounds = useRef({ width: 0, height: 0 });
  const active = lines[step];
  const start = active?.[0];
  function point(event: GestureResponderEvent) {
    const { locationX, locationY } = event.nativeEvent;
    return padPoint(locationX, locationY, bounds.current.width, bounds.current.height);
  }
  function finish(event: GestureResponderEvent) {
    lock?.(false);
    const line = [...drawing.current, point(event)];
    const valid = matchesStroke(active, line);
    setInk([]);
    if (valid) {
      setWritten(previous => [...previous, line]);
      setStep(step + 1);
      if (step + 1 === lines.length) complete?.(!missed);
      setMessage("");
    } else {
      setMissed(true);
      setMessage("Try that stroke again. Start at the dot and follow the line.");
    }
  }
  return <>
    <View style={{ alignItems: "center", gap: 5 }}>
      <T bold size={14}>{active ? "Stroke " + (step + 1) + " of " + lines.length : "All strokes complete"}</T>
      <View style={{ width: size, height: size, borderRadius: 18, backgroundColor: c.surface, overflow: "hidden" }}>
          <Svg width={size} height={size} viewBox="0 0 109 109" preserveAspectRatio="xMidYMid meet" pointerEvents="none">
            <Path d="M0 54.5H109 M54.5 0V109" stroke={c.line} strokeDasharray="3 3" />
            {lines.map((line, index) => <Polyline key={index} points={points(written[index] ?? line)} fill="none" strokeWidth={lines.length > 10 ? 2.2 : 3.6}
              strokeLinecap="round" strokeLinejoin="round" stroke={index === step ? c.accent : c.ink} opacity={index > step ? 0.13 : 1} />)}
            {start && <Circle cx={start.x} cy={start.y} r={3.3} fill={c.accent} stroke={c.surface} strokeWidth={1} />}
            {ink.length === 1 && <Circle cx={ink[0].x} cy={ink[0].y} r={1.5} fill={c.positive} />}
            {ink.length > 1 && <Polyline points={points(ink)} stroke={c.positive} strokeWidth={3} strokeLinecap="round" fill="none" />}
          </Svg>
          {trace && <View collapsable={false} style={StyleSheet.absoluteFill}
            onLayout={e => { bounds.current = e.nativeEvent.layout; }}
            onStartShouldSetResponder={() => !!active && bounds.current.width > 0 && bounds.current.height > 0}
            onResponderTerminationRequest={() => false}
            onResponderGrant={e => {
              drawing.current = [point(e)];
              setInk([...drawing.current]);
              lock?.(true);
            }}
            onResponderMove={e => {
              drawing.current.push(point(e));
              setInk([...drawing.current]);
            }}
            onResponderTerminate={() => { lock?.(false); setInk([]); }}
            onResponderRelease={finish} />}
      </View>
      <T size={13} color={message ? c.accent : c.muted}>{message || (active ? "Start at the dot." : "Nicely written.")}</T>
    </View>
    {!trace && <View style={row}>
      <LessonAction style={{ flex: 1 }} secondary disabled={!step} title="Previous" press={() => setStep(step - 1)} />
      <LessonAction style={{ flex: 1 }} secondary title={step === lines.length - 1 ? "Replay" : "Next stroke"}
        press={() => setStep((step + 1) % lines.length)} />
    </View>}
    <T size={11} color={c.muted}>Strokes adapted from KanjiVG, Ulrich Apel and contributors, CC BY-SA 3.0</T>
  </>;
}

export function KanaPractice({ item, skill, pool, speed, next, confusedWith }: {
  item: Kana; skill: Skill; pool: Kana[]; speed: number; confusedWith?: string; next?: (correct: boolean, confusedWith?: string) => void;
}) {
  const c = useLessonColors();
  const window = useWindowDimensions();
  const [space, setSpace] = useState({ width: window.width - 32, height: window.height - 140 });
  const [drawing, setDrawing] = useState(false);
  const [written, setWritten] = useState<boolean>();
  const compact = space.height < 610;
  const gap = compact ? 7 : 12;
  const padSize = Math.floor(Math.min(space.width, skill === "write"
    ? Math.max(160, Math.min(340, space.height - 224))
    : Math.max(116, Math.min(218, space.height - (compact ? 394 : 450)))));

  function layout(content: React.ReactNode, footer?: React.ReactNode) {
    if (!next) return content;
    return <View style={{ flex: 1 }} onLayout={({ nativeEvent }) => setSpace(nativeEvent.layout)}>
      <ScrollView style={{ flex: 1 }} keyboardShouldPersistTaps="handled" scrollEnabled={!drawing}
        contentContainerStyle={{ gap, paddingVertical: gap }}>
        {content}
      </ScrollView>
      {!!footer && <View style={{ gap: 5, paddingTop: 5, paddingBottom: 8 }}>{footer}</View>}
    </View>;
  }

  const [choices] = useState(() => shuffle([item, ...distractors(item, shuffle(pool), confusedWith)]));
  const [lines] = useState(() => strokes(item));
  const label = item.example ? item.example + " · " + item.reading : item.reading;
  const example = wordFor(item);
  if (skill === "write") return layout(<>
    <Instruction skill={skill}>Trace {item.glyph} in stroke order</Instruction>
    <Writing lines={lines} trace size={padSize} complete={setWritten} lock={setDrawing} />
  </>, <LessonAction title="Continue" disabled={written === undefined} press={() => {
    if (written !== undefined) next?.(written);
  }} />);
  if (skill === "study") return layout(<>
    {next && <Instruction skill={skill}>Meet the character</Instruction>}
    <View style={next ? { ...row, padding: 10, borderRadius: 16, backgroundColor: c.surface } : row}>
      <T size={compact ? 34 : 44}>{item.glyph}</T>
      <View style={{ flex: 1 }}>
        <T bold size={17} color={c.positive}>{label}</T>
        {item.example && <T size={12} color={c.muted}>Small {item.base}</T>}
        {item.sound === "お" && item.reading === "wo" && <T size={12}>Usually pronounced “o”</T>}
      </View>
      <View style={{ width: 126 }}><Sound item={item} speed={speed} heard={() => {}} /></View>
    </View>
    {example && <View style={{ ...row, padding: 10, borderRadius: 14, backgroundColor: c.surface }}>
      <View style={{ flex: 1, gap: 4 }}>
        <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
          {Array.from(example.word).map((glyph, i) =>
            <T key={i} size={23} bold={glyph === item.glyph} color={glyph === item.glyph ? c.accent : c.ink}>{glyph}</T>)}
        </View>
        <T size={13} color={c.muted}>{example.reading} · {example.meaning}</T>
      </View>
      <View style={{ width: 126 }}><Sound item={item} word={example.word} speed={speed} heard={() => {}} /></View>
    </View>}
    <Writing lines={lines} trace={false} size={padSize} />
  </>, <LessonAction title="Practise writing" press={() => next?.(true)} />);
  if (skill === "arrange") {
    const word = example?.word ?? item.example ?? item.glyph;
    const reading = example?.reading ?? item.reading;
    const parts = wordTiles(word, reading);
    return <ArrangeQuestion parts={parts} speed={speed} sound={word} next={next}
      cue={parts.at(-1) === "読みます。" ? `${word} is read as “${reading}”.` : [example?.meaning, reading].filter(Boolean).join(" · ")}/>;
  }
  const listen = skill === "listen" || skill === "dictation";
  const find = skill === "find";
  const prompt = {
    read: "Choose the reading",
    find: "Which kana matches this reading?",
    listen: "Which character did you hear?",
    recall: "Type the reading from memory",
    dictation: "Type what you hear",
  }[skill];
  return <CharacterQuestion skill={skill} prompt={prompt} sound={item.sound} speed={speed}
    cue={find ? item.reading : item.example ?? item.glyph} glyph={item.glyph}
    hint={item.example && (find || skill === "listen") ? "Choose the small kana in this sound." : undefined}
    choices={choices.map(k => ({ glyph: k.glyph, text: skill === "read" ? k.reading : k.glyph }))}
    placeholder="Answer in romaji · Latin letters" accepts={text => acceptsReading(item, text, listen)}
    explain={(_text, correct, selection) => {
      const picked = choices.find(k => k.glyph === selection);
      return item.glyph + " · " + label + (!correct && picked ? " / " + picked.glyph + " · " + picked.reading : "");
    }}
    next={(correct, confused) => next?.(correct, confused)} />;
}
