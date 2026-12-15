import React, { useState } from "react";
import { View } from "react-native";
import Slider from "@react-native-community/slider";
import BookOpen from "lucide-react-native/icons/book-open";
import Check from "lucide-react-native/icons/check";
import ClipboardList from "lucide-react-native/icons/clipboard-list";
import Headphones from "lucide-react-native/icons/headphones";
import Timer from "lucide-react-native/icons/timer";
import Zap from "lucide-react-native/icons/zap";
import { mockMinutes, mockQuestionCount, mockSections } from "../supabase/functions/_shared/learning";
import { levels, practiceSubjects, type Level, type PracticeSkill, type PracticeSubject } from "./study";
import { TextInput } from "./theme/typography";
import { between, Label, row, T, Tap, useTheme } from "./ui";
import { LessonAction } from "./lesson/LessonUI";

const subjectStyles = {
  Kanji: ["字", "#FBE3D9", "#973E25"],
  Vocabulary: ["語", "#D9F0E1", "#246344"],
  Grammar: ["文", "#DFEAFF", "#295996"],
  Radicals: ["部", "#EBE1FB", "#664694"],
};

function Picks<TValue extends string | number>({ items, active, choose, label = String }: {
  items: readonly TValue[]; active: (item: TValue) => boolean; choose: (item: TValue) => void; label?: (item: TValue) => string;
}) {
  const c = useTheme();
  return <View style={{ ...row, gap: 6 }}>
    {items.map(value => <Tap key={value} selected={active(value)} onPress={() => choose(value)}
      style={{ flex: 1, minHeight: 44, paddingVertical: 6, alignItems: "center", justifyContent: "center",
        borderRadius: 14, backgroundColor: active(value) ? c.accent : c.rail }}>
      <T bold size={14} color={active(value) ? c.bg : c.ink}>{label(value)}</T>
    </Tap>)}
  </View>;
}

export function Practice({ level, start, sample, openSkill, learningActions }: {
  level: Level;
  start: (subjects: PracticeSubject[], levels: Level[], count: number, seconds: number) => void;
  sample: (level: Level, minutes: number) => void;
  openSkill: (skill: PracticeSkill) => void;
  learningActions: React.ReactNode;
}) {
  const c = useTheme();
  const [test, setTest] = useState(false);
  const [subjects, select] = useState<PracticeSubject[]>(["Kanji"]);
  const [selected, setLevels] = useState<Level[]>([level]);
  const [examLevel, setExamLevel] = useState(level);
  const [minutes, setMinutes] = useState(mockMinutes);
  const [countInput, setCount] = useState("10");
  const [seconds, setSeconds] = useState(20);
  const count = Number(countInput);
  const validCount = count >= 5 && count <= 100;
  const box = { backgroundColor: c.surface, borderRadius: 23, padding: 16, gap: 14 };
  function chooseLevel(item: Level) {
    if (test) return setExamLevel(item);
    if (selected.length === 1 && selected.includes(item)) return;
    setLevels(levels.filter(l => l === item ? !selected.includes(l) : selected.includes(l)));
  }
  return <View style={{ gap: 17, maxWidth: 620, width: "100%", alignSelf: "center" }}>
    <View style={between}>
      <T bold size={30} style={{ letterSpacing: -1 }}>Practice</T>
      <Label>練習</Label>
    </View>
    <View style={{ ...row, backgroundColor: c.surface, padding: 5, borderRadius: 20, gap: 4 }}>
      {["Custom quiz", "Sample test"].map((title, i) => {
        const active = test === Boolean(i);
        const Icon = i ? ClipboardList : Zap;
        const color = active ? "#FBFFEA" : c.muted;
        return <Tap key={title} selected={active} onPress={() => setTest(Boolean(i))} style={{ ...row, gap: 6,
          flex: 1, justifyContent: "center", minHeight: 46, borderRadius: 16, backgroundColor: active ? "#215338" : "transparent" }}>
          <Icon size={17} color={color}/><T size={14} bold color={color}>{title}</T>
        </Tap>;
      })}
    </View>
    {test ? <View style={{ backgroundColor: "#193F30", padding: 20, borderRadius: 24, gap: 13 }}>
      <Label color="#BCE994">JLPT {examLevel} · SAMPLE TEST</Label>
      <T size={24} bold color="#FFFFFF">{mockQuestionCount} questions · {minutes} min</T>
      {mockSections.map((section, i) => <View key={section} style={row}>
        <T bold color="#BCE994">0{i + 1}</T><T color="#F3F8EF">{section}</T>
      </View>)}
      <T size={13} color="#D3E8DA">One timer covers all three sections. Review your answers after submission.</T>
    </View> : <View style={{ gap: 10 }}>
      <View style={between}>
        <T bold size={18}>Choose subjects</T>
        <Tap onPress={() => select(subjects.length === practiceSubjects.length ? [] : [...practiceSubjects])}
          style={{ paddingVertical: 9, paddingHorizontal: 4 }}>
          <T bold size={13} color={c.accent}>{subjects.length === practiceSubjects.length ? "Clear all" : "Select all"}</T>
        </Tap>
      </View>
      <View style={{ flexDirection: "row", flexWrap: "wrap", margin: -5 }}>
        {practiceSubjects.map(subject => {
          const [glyph, fill, ink] = subjectStyles[subject];
          const on = subjects.includes(subject);
          return <View key={subject} style={{ width: "50%", padding: 5 }}>
            <Tap label={subject} selected={on} onPress={() => select(practiceSubjects.filter(s => s === subject ? !on : subjects.includes(s)))}
              style={{ flex: 1, backgroundColor: on ? fill : c.surface, padding: 12, gap: 7, borderRadius: 20,
                borderWidth: 1.5, borderBottomWidth: 4, borderColor: on ? ink : c.line }}>
              <View style={between}>
                <View style={{ width: 36, height: 36, backgroundColor: fill, alignItems: "center", justifyContent: "center", borderRadius: 11 }}>
                  <T bold size={23} color={ink}>{glyph}</T>
                </View>
                <View style={{ width: 23, height: 23, borderRadius: 12, borderWidth: 1.5, borderColor: on ? ink : c.line,
                  alignItems: "center", justifyContent: "center", backgroundColor: on ? ink : c.rail }}>
                  {on && <Check color="white" size={15} strokeWidth={3}/>}
                </View>
              </View>
              <T bold size={16} color={on ? ink : c.ink}>{subject}</T>
            </Tap>
          </View>;
        })}
      </View>
      {!subjects.length && <T size={13}>Choose at least one subject to start.</T>}
    </View>}
    <View style={box}>
      <View style={between}>
        <T bold size={16}>JLPT level</T>
        {!test && <T size={12} color={c.muted}>Pick one or more</T>}
      </View>
      <Picks items={levels} active={l => test ? l === examLevel : selected.includes(l)} choose={chooseLevel}/>
      {!test && <View style={{ gap: 2 }}>
        <View style={between}>
          <T bold size={16}>Questions</T>
          <TextInput accessibilityLabel="Question count, 5 to 100" keyboardType="number-pad" maxLength={3}
            value={countInput} selectTextOnFocus onChangeText={v => setCount(v.replace(/[^0-9]/g, ""))}
            style={{ minWidth: 66, minHeight: 44, textAlign: "center", color: c.ink, backgroundColor: c.rail, borderRadius: 13, fontSize: 18, fontWeight: "700" }}/>
        </View>
        <Slider accessibilityLabel="Number of questions" minimumValue={5} maximumValue={100} step={1}
          value={Math.max(5, Math.min(100, count))} onValueChange={v => setCount(String(Math.round(v)))}
          minimumTrackTintColor={c.accent} maximumTrackTintColor={c.line} thumbTintColor={c.accent} style={{ height: 35 }}/>
        <View style={between}><T size={12} color={c.muted}>5</T>
          {!validCount && <T size={12}>Enter 5 to 100 questions</T>}<T size={12} color={c.muted}>100</T></View>
      </View>}
      <View style={row}><Timer size={18} color={c.accent}/><T bold size={16}>{test ? "Test duration" : "Time per question"}</T></View>
      {test ? <Picks items={[10, 15, 20, 30]} active={n => minutes === n} choose={setMinutes} label={n => n + " min"}/>
        : <Picks items={[0, 10, 20, 30, 60]} active={n => n === seconds} choose={setSeconds} label={n => n ? n + "s" : "Off"}/>}
      <LessonAction title={test ? "Start sample test" : validCount ? `Start quiz · ${count} questions` : "Start quiz"}
        disabled={!test && (!validCount || !subjects.length)}
        press={() => test ? sample(examLevel, minutes) : start(subjects, selected, count, seconds)}
        style={{ borderRadius: 17, borderBottomWidth: 4, borderColor: "#153A26" }}/>
    </View>
    <T bold size={19}>Reading and listening</T>
    <View style={row}>
      {(["Reading", "Listening"] as const).map(skill => {
        const Icon = skill === "Reading" ? BookOpen : Headphones;
        return <Tap key={skill} onPress={() => openSkill(skill)}
          style={{ flex: 1, padding: 16, gap: 10, borderRadius: 19, backgroundColor: skill === "Reading" ? "#FFF0D1" : "#DDEAFB" }}>
          <Icon size={24} color="#263F47"/><T bold size={16} color="#263F47">{skill}</T>
        </Tap>;
      })}
    </View>
    <T bold size={19}>Review</T>
    {learningActions}
  </View>;
}

export function ComprehensionSetup({ level, skill, start }: { level: Level; skill: PracticeSkill; start: (level: Level) => void }) {
  const [selected, select] = useState(level);
  const c = useTheme();
  const listening = skill === "Listening";
  const Icon = listening ? Headphones : BookOpen;
  return <View style={{ backgroundColor: c.surface, gap: 17, borderRadius: 24, padding: 19 }}>
    <Icon color={c.accent} size={32}/>
    <T bold size={22}>Passage comprehension</T>
    <T color={c.muted}>{listening ? "Listen to short passages with your device’s Japanese voice. Replay as often as you need." : "Read short passages and answer questions about the details."}</T>
    <Picks items={levels} active={l => l === selected} choose={select}/>
    <LessonAction title={listening ? "Start listening" : "Start reading"} press={() => start(selected)}/>
  </View>;
}
