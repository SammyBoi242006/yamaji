import React, { useEffect, useRef, useState } from "react";
import { Keyboard, Pressable, ScrollView, View, useWindowDimensions } from "react-native";
import Check from "lucide-react-native/icons/check";
import X from "lucide-react-native/icons/x";
import AudioLines from "lucide-react-native/icons/audio-lines";
import * as Speech from "expo-speech";
import Volume2 from "lucide-react-native/icons/volume-2";
import { japaneseVoice } from "./audio/voice";
import { speechRates } from "./Pronunciation";
import { LessonAction, useLessonColors } from "./lesson/LessonUI";
import { T, Tap, row } from "./ui";
import { TextInput } from "./theme/typography";
import { Instruction, Playback, Waves } from "./CharacterFrame";
import type { Skill } from "./kana";

export function Sound({ item, speed, heard, word, listen = false, manual = false }: { item: { sound: string }; speed: number; heard: () => void; word?: string; listen?: boolean; manual?: boolean }) {
  const c = useLessonColors();
  const [playing, setPlaying] = useState(false);
  const [error, setError] = useState("");
  const playback = React.useContext(Playback);
  const generation = useRef(0);
  useEffect(() => () => { generation.current++; void Speech.stop(); }, []);
  useEffect(() => {
    if (!playback.auto || word || manual) return;
    const initial = generation.current;
    let automatic: number | undefined;
    const timer = setTimeout(() => {
      if (initial !== generation.current) return;
      void play();
      automatic = generation.current;
    }, 240);
    return () => {
      clearTimeout(timer);
      if (automatic !== generation.current) return;
      generation.current++;
      setPlaying(false);
      void Speech.stop();
    };
  }, [playback.auto, item.sound, manual, word]);
  async function play() {
    const request = ++generation.current;
    setPlaying(true);
    setError("");
    function failed() {
      if (request !== generation.current) return;
      setPlaying(false);
      setError("Check that a Japanese voice is installed in device settings, then try again.");
    }
    try {
      const voice = await japaneseVoice();
      if (!voice) return failed();
      if (generation.current !== request) return;
      await Speech.stop();
      if (generation.current !== request) return;
      Speech.speak(word ?? item.sound, {
        language: "ja-JP", voice: voice.identifier, rate: speechRates[playback.speed ?? speed],
        onDone: () => { if (generation.current === request) { setPlaying(false); heard(); } },
        onStopped: () => { if (generation.current === request) setPlaying(false); },
        onError: failed,
      });
    } catch { failed(); }
  }
  const color = listen ? c.actionInk : c.positive;
  return <>
    <Tap disabled={playing} onPress={play} style={{ ...row, backgroundColor: listen ? c.action : c.raised, borderRadius: listen ? 36 : 14, paddingHorizontal: 10, minHeight: listen ? 64 : 48, justifyContent: "center" }}>
      {listen ? <AudioLines size={30} color={color} /> : <Volume2 size={18} color={color} />}
      <T color={color} size={listen ? 17 : 14} style={{ flexShrink: 1 }}>{playing ? "Playing…" : word ? "Hear word" : "Play sound"}</T>
    </Tap>
    {!!error && <T color={c.accent}>{error}</T>}
  </>;
}


type Choice = { glyph: string; text: string };
type QuestionProps = {
  skill: Exclude<Skill, "study" | "write">; prompt: string; hint?: string; cue: string;
  sound: string; speed: number; glyph: string; choices: Choice[]; placeholder: string;
  accepts: (text: string) => boolean; explain: (text: string, correct: boolean, picked?: string) => string;
  next: (correct: boolean, confusedWith?: string) => void;
};

export function CharacterQuestion({ skill, prompt, hint, cue, sound, speed, glyph, choices, placeholder, accepts, explain, next }: QuestionProps) {
  const c = useLessonColors();
  const [height, measure] = useState(useWindowDimensions().height - 170);
  const compact = height < 510;
  const [text, input] = useState("");
  const [heard, hear] = useState(false);
  const [picked, pick] = useState<string>();
  const [result, mark] = useState<boolean>();
  const typed = skill === "recall" || skill === "dictation";
  const listening = skill === "listen" || skill === "dictation";
  const checked = result !== undefined;
  const locked = listening && !heard;
  function check(reveal = false) {
    if (locked || checked || (!reveal && !text.trim())) return;
    Keyboard.dismiss();
    mark(!reveal && accepts(text));
  }
  return <View style={{ flex: 1, gap: 8 }} onLayout={e => measure(e.nativeEvent.layout.height)}>
    <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}
      contentContainerStyle={{ flexGrow: 1, justifyContent: "space-evenly", gap: compact ? 10 : 20, paddingVertical: 6 }}>
      <View style={{ backgroundColor: c.surface, borderRadius: 24, borderColor: c.line, borderWidth: 1,
        borderBottomWidth: 4, overflow: "hidden" }}>
        <Waves />
        <View style={{ gap: compact ? 10 : 19, paddingHorizontal: 19, paddingTop: compact ? 14 : 22, paddingBottom: compact ? 30 : 42 }}>
          <Instruction skill={skill}>{prompt}</Instruction>
          <View style={{ alignItems: "center", justifyContent: "center", minHeight: compact ? 64 : 100 }}>
            {listening ? <View style={{ width: "90%", maxWidth: 230 }}>
              <Sound listen item={{ sound }} speed={speed} heard={() => hear(true)} />
            </View> : <T size={cue.length > 6 ? 30 : cue.length > 2 ? 42 : compact ? 54 : 74} style={{ textAlign: "center" }}>{cue}</T>}
          </View>
          {!!hint && <T size={14} color={c.muted} style={{ textAlign: "center" }}>{hint}</T>}
        </View>
      </View>
      {typed ? <View style={{ gap: 8 }}>
        <T size={14} bold color={c.positive}>{placeholder}</T>
        <TextInput value={text} onChangeText={input} editable={!checked && !locked}
        accessibilityLabel={placeholder} placeholder={locked ? "Listen first" : "Type the reading"} placeholderTextColor={c.muted}
        autoCapitalize="none" autoCorrect={false} returnKeyType="done" onSubmitEditing={() => check()}
        style={{ backgroundColor: c.surface, color: c.ink, fontSize: 20, padding: 16, borderRadius: 16, borderWidth: 1,
          borderBottomWidth: 3, borderColor: text ? c.selection : c.line, textAlign: "center" }} />
      </View>
        : <View style={{ flexDirection: "row", flexWrap: "wrap", marginHorizontal: -5 }}>
          {choices.map(option => {
            const correct = checked && option.glyph === glyph;
            const wrong = checked && picked === option.glyph && !correct;
            const Icon = correct ? Check : X;
            return <View key={option.glyph} style={{ width: choices.length === 1 ? "100%" : "50%", padding: 5 }}>
              <Pressable accessibilityRole="button" accessibilityLabel={option.text + (correct ? ", correct" : wrong ? ", incorrect" : "")}
                disabled={locked || checked} onPress={() => { pick(option.glyph); mark(option.glyph === glyph); }}
                style={({ pressed }) => ({ flex: 1, padding: 12, minHeight: compact ? 62 : 86, borderRadius: 18, justifyContent: "center",
                  borderWidth: 1.3, borderBottomWidth: pressed ? 2 : 5, transform: [{ translateY: pressed ? 3 : 0 }],
                  backgroundColor: correct ? c.selected : wrong ? c.correction : c.surface,
                  borderColor: correct ? c.selection : wrong ? c.accent : c.line, opacity: locked ? 0.58 : 1 })}>
                {(correct || wrong) && <View style={{ alignSelf: "center" }}><Icon size={17} color={correct ? c.positive : c.accent} /></View>}
                <T size={skill === "read" ? option.text.length > 7 ? 17 : 22 : 32} style={{ textAlign: "center" }}>{option.text}</T>
              </Pressable>
            </View>;
          })}
        </View>}
    </ScrollView>
    {checked ? <>
      <View accessibilityLiveRegion="polite" style={{ ...row, padding: 12, borderRadius: 16, backgroundColor: result ? c.raised : c.correction }}>
        <View style={{ flex: 1, gap: 3 }}>
          <T color={result ? c.positive : c.accent}>{result ? "Correct" : "We’ll revisit this"}</T>
          <T size={15}>{explain(text, result, picked)}</T>
        </View>
        {!listening && <View style={{ maxWidth: "44%" }}><Sound manual item={{ sound }} speed={speed} heard={() => {}} /></View>}
      </View>
      <LessonAction title="Continue" press={() => next(result, result ? undefined : picked)} />
    </> : typed && <View style={row}>
      <LessonAction secondary title="Reveal" disabled={locked} press={() => check(true)} />
      <LessonAction style={{ flex: 1 }} title="Check answer" disabled={!text.trim() || locked} press={() => check()} />
    </View>}
  </View>;
}
