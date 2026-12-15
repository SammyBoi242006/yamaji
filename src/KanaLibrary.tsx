import React, { useEffect, useState } from "react";
import { Image, Modal, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Search from "lucide-react-native/icons/search";
import { alphabet, answer, kanaChart, fresh, plan, status, type Kana, type Progress, type Script } from "./kana";
import { KanaPractice } from "./KanaPractice";
import { JourneySheet } from "./journey/JourneySheet";
import { LessonAction, useLessonColors } from "./lesson/LessonUI";
import { StudyBackdrop } from "./theme/StudyBackdrop";
import { libraryDark } from "./Library";
import { CharacterFrame } from "./CharacterFrame";
import { TextInput, RegularText } from "./theme/typography";
import { useReducedMotion } from "./theme/useReducedMotion";
import { between, dark, Label, Meter, Panel, row, T, Tap } from "./ui";

const letters = { Hiragana: alphabet("Hiragana"), Katakana: alphabet("Katakana") };
const states = ["New", "Learning", "Review", "Learned"] as const;
const art = require("../assets/kana-study.png");

export function KanaLibrary({ script, progress = fresh, save, speed, celebration }: {
  celebration: React.ReactNode;
  script: Script; progress?: Progress; save: (progress: Progress) => void; speed: number;
}) {
  const c = useLessonColors();
  const reduced = useReducedMotion();
  const [query, setQuery] = useState("");
  const [preview, setPreview] = useState<Kana>();
  const [open, setOpen] = useState(false);
  const [summary, setSummary] = useState<string[]>([]);
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(timer);
  }, []);
  const all = letters[script];
  const { cards, session } = progress;
  const learned = all.filter(k => status(cards[k.glyph], now) === "Learned").length;
  const introduced = all.filter(k => cards[k.glyph]).length;
  const hasNew = introduced < all.length;
  const due = all.filter(k => status(cards[k.glyph], now) === "Review").length;
  const colors = {
    New: c.rail, Learning: c.bg === dark.bg ? "#664C25" : "#F6E2AF",
    Review: c.wash, Learned: c.selected,
  };
  const search = query.trim().toLowerCase();
  const visible = all.filter(k => k.glyph === search || k.reading.includes(search) || k.example?.includes(search));
  const task = session?.queue[0];
  const current = all.find(k => k.glyph === task?.glyph);
  const available = all.filter(k => cards[k.glyph]);
  const percent = Math.round(learned * 100 / all.length);
  function close() {
    setOpen(false);
    setNow(Date.now());
  }
  function start(reviewOnly = false) {
    save(plan(all, progress, Date.now(), reviewOnly));
    setOpen(true);
  }
  function submit(correct: boolean, confusedWith?: string) {
    if (!session) return;
    const updated = answer(progress, correct, Date.now(), confusedWith);
    if (!updated.session) {
      setSummary([...new Set(session.mistakes)]);
      setNow(Date.now());
    }
    save(updated);
  }
  return <View style={{ gap: 14 }}>
    <Panel style={{ padding: 16, gap: 12, overflow: "hidden" }}>
      <Image accessible={false} pointerEvents="none" source={art} resizeMode="stretch"
        style={{ position: "absolute", right: 0, bottom: 0, width: "100%", height: "250%", opacity: c.bg === dark.bg ? 0.12 : 0.48 }} />
      <View style={between}>
        <View style={{ gap: 4 }}>
          <Label>{script.toUpperCase()}</Label>
          <T bold size={18}>{learned} of {all.length} learned</T>
        </View>
        <T bold color={c.positive} size={23}>{percent}%</T>
      </View>
      <Meter value={percent} color={c.selection} />
      <T size={13} color={c.muted}>{introduced - learned - due} learning · {due} due for review</T>
      <LessonAction title={session ? "Resume lesson" : hasNew ? "Learn characters" : "Review characters"} press={() => start()} />
      {!session && hasNew && due > 0 && <LessonAction secondary title="Review due characters" press={() => start(true)} />}
    </Panel>
    <View style={{ ...row, paddingHorizontal: 14, backgroundColor: c.surface, borderWidth: 1, borderColor: c.line, borderRadius: 12 }}>
      <Search size={18} color={c.muted} />
      <TextInput accessibilityLabel={"Search " + script} placeholder="Search kana or romaji" placeholderTextColor={c.muted}
        autoCapitalize="none" autoCorrect={false} value={query} onChangeText={setQuery} style={{ flex: 1, color: c.ink, minHeight: 46 }} />
    </View>
    <Panel style={{ padding: 12, gap: 14 }}>
      <View style={{ ...between, flexWrap: "wrap", gap: 6 }}>
        {states.map(state => <View key={state} style={{ ...row, gap: 4 }}>
          <View style={{ height: 12, width: 12, borderRadius: 3, backgroundColor: colors[state], borderWidth: 1, borderColor: c.line }} />
          <T size={11}>{state}</T>
        </View>)}
      </View>
      {kanaChart(script, visible).map(section => (
        <View key={section.title} style={{ gap: 6 }}>
          <T bold size={17}>{section.title}</T>
          <View style={{ flexDirection: "row" }}>
            {["a", "i", "u", "e", "o"].map(vowel => (
              <View key={vowel} style={{ width: "20%", alignItems: "center" }}>
                <T bold color={c.muted}>{vowel}</T>
              </View>
            ))}
          </View>
          {section.lines.map(line => (
            <View key={line.find(Boolean)?.glyph} style={{ flexDirection: "row" }}>
              {line.map((item, column) => {
                if (!item) return <View key={column} style={{ width: "20%" }} />;
                const state = status(cards[item.glyph], now);
                return <View key={item.glyph} style={{ width: "20%", padding: 3 }}>
                  <Tap label={item.glyph + ", " + item.reading + ", " + state} onPress={() => setPreview(item)}
                    style={{ backgroundColor: colors[state], minHeight: 46, aspectRatio: 1, justifyContent: "center", alignItems: "center", borderRadius: 10 }}>
                    <T size={26}>{item.glyph}</T>
                  </Tap>
                </View>;
              })}
            </View>
          ))}
        </View>
      ))}
      {!visible.length && <T color={c.muted}>No characters found.</T>}
    </Panel>
    {preview && <JourneySheet title={preview.glyph} eyebrow={script + " · " + status(cards[preview.glyph], now)}
      close={() => setPreview(undefined)} reducedMotion={reduced}>
      <KanaPractice item={preview} skill="study" speed={speed} pool={all} />
    </JourneySheet>}
    {!open && celebration}
    {open && <CharacterSession title={script} progress={progress} total={all.length} now={now}
      summary={summary} close={close} celebration={celebration}>
      {current && task && <KanaPractice item={current} skill={task.skill} speed={speed} pool={available}
        confusedWith={cards[current.glyph].skills?.[task.skill]?.confusedWith} next={submit} />}
    </CharacterSession>}
  </View>;
}

export function CharacterSession({ title, progress, total, now, summary, close, celebration, children }: {
  title: string; progress: Progress; total: number; now: number; summary: string[];
  close: () => void; celebration: React.ReactNode; children: React.ReactNode;
}) {
  const c = useLessonColors();
  const reduced = useReducedMotion();
  const { cards, session } = progress;
  const task = session?.queue[0];
  const [options, show] = useState(false);
  const introduced = Object.keys(cards).length;
  const learned = Object.values(cards).filter(card => status(card, now) === "Learned").length;
  const percent = Math.round(learned * 100 / total);
  return <Modal animationType={reduced ? "none" : "slide"} onRequestClose={() => options ? show(false) : close()}>
      <RegularText.Provider value={!!session}>
      <SafeAreaView style={{ flex: 1, backgroundColor: c.bg }}>
        <StudyBackdrop night={c.bg === dark.bg || c.bg === libraryDark.bg} library={c.library} />
        {session && task ?
          <CharacterFrame title={title} session={session} close={close} options={options} show={show}>{children}</CharacterFrame>
          : <View style={{ flex: 1, justifyContent: "center", padding: 22, gap: 18 }}>
            <T bold size={30}>Session complete</T>
            <T>{introduced} introduced · {learned} learned</T>
            <T>Characters become learned after successful reviews on different days.</T>
            <Meter value={percent} color={c.selection} />
            {summary.length > 0 && <Panel>
              <T bold>Coming back for extra practice</T>
              <T size={26}>{summary.join("  ")}</T>
              <T color={c.muted}>Missed skills return for review after 10 minutes.</T>
            </Panel>}
            <LessonAction title="Back to characters" press={close} />
          </View>}
        {celebration}
      </SafeAreaView>
      </RegularText.Provider>
    </Modal>;
}
