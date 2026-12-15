import React, { createContext, useState } from "react";
import { Keyboard, KeyboardAvoidingView, Platform, Pressable, StyleSheet, View } from "react-native";
import Svg, { Path } from "react-native-svg";
import X from "lucide-react-native/icons/x";
import Sliders from "lucide-react-native/icons/sliders-horizontal";
import Volume from "lucide-react-native/icons/volume-2";
import VolumeOff from "lucide-react-native/icons/volume-x";
import Check from "lucide-react-native/icons/check";
import { useLessonColors } from "./lesson/LessonUI";
import type { Progress, Skill } from "./kana";
import { between, row, T, Tap } from "./ui";

export const Playback = createContext<{ auto: boolean; speed?: number }>({ auto: false });
const labels = { arrange: "Arrange", study: "Explore", write: "Writing", read: "Recognition", find: "Matching",
  listen: "Listening", recall: "Recall", dictation: "Dictation" };
const seals = { arrange: "組", study: "学", write: "書", read: "読", find: "選", listen: "聴", recall: "思", dictation: "音" };

export function Instruction({ skill, children }: { skill: Skill; children: React.ReactNode }) {
  const c = useLessonColors();
  return <View style={{ ...row, gap: 12 }}>
    <View style={{ borderWidth: 1.5, borderColor: c.accent, width: 32, height: 32, borderRadius: 8,
      alignItems: "center", justifyContent: "center", transform: [{ rotate: "-5deg" }] }}>
      <T size={20} color={c.accent}>{seals[skill]}</T>
    </View>
    <T size={21} style={{ flex: 1 }}>{children}</T>
  </View>;
}

// Two offset rows of overlapping seigaiha arcs along the paper edge.
export function Waves() {
  const c = useLessonColors();
  return <View pointerEvents="none" style={{ opacity: 0.19, position: "absolute", bottom: 0, width: "100%" }}>
    <Svg width="100%" height={32} viewBox="0 0 360 32" preserveAspectRatio="xMidYMax slice">
      {[0, 1].map(i => Array.from({ length: 11 }, (_, j) => {
        const x = j * 40 - i * 20, y = 24 + i * 12;
        return <Path key={i + "-" + j} stroke={c.selection} fill={c.surface} strokeWidth={1.2}
          d={[20, 15, 10, 5].map(r => "M" + (x-r) + " " + y + "a" + r + " " + r + " 0 0 1 " + (2*r) + " 0").join(" ")} />;
      }))}
    </Svg>
  </View>;
}

export function CharacterFrame({ title, session, close, children, options, show }: {
  options: boolean; show: (open: boolean) => void;
  title: string; session: NonNullable<Progress["session"]>; close: () => void; children: React.ReactNode;
}) {
  const c = useLessonColors();
  const [auto, toggle] = useState(false);
  const [count, showCount] = useState(true);
  const [speed, setSpeed] = useState<number>();
  const task = session.queue[0];
  const remaining = session.queue.length;
  const value = 100 * session.completed / (session.completed + remaining);
  const position = `${value}%` as const;
  const Speaker = auto ? Volume : VolumeOff;
  return <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined}
    style={{ flex: 1, width: "100%", maxWidth: 540, alignSelf: "center", paddingHorizontal: 18 }}>
    <View style={{ ...row, gap: 12, minHeight: 54 }}>
      <Tap label="Pause lesson" onPress={close} style={{ padding: 11, marginLeft: -10 }}><X size={23} color={c.ink} /></Tap>
      <View accessibilityRole="progressbar" accessibilityLabel="Lesson progress"
        accessibilityValue={{ min: 0, now: Math.round(value), max: 100 }}
        style={{ flex: 1, height: 9, backgroundColor: c.line, borderRadius: 8 }}>
        <View style={{ width: position, height: 9, backgroundColor: c.selection, borderRadius: 8 }} />
        <View style={{ position: "absolute", left: position, marginLeft: -8, top: -4, width: 17, height: 17,
          borderRadius: 9, backgroundColor: c.selection, borderWidth: 3, borderColor: c.surface }} />
      </View>
      {count && <T size={13} style={{ paddingLeft: 3 }}>{remaining} left</T>}
    </View>
    <View style={{ ...between, paddingBottom: 8 }}>
      <T size={14} color={c.muted}>{title}</T>
      <T size={14} color={c.positive}>{session.reviews.includes(task.glyph) ? "Review · " : ""}{labels[task.skill]}</T>
    </View>
    <Playback.Provider value={{ auto, speed }}>
      <View key={session.completed + "-" + session.mistakes.length} style={{ flex: 1 }}>{children}</View>
    </Playback.Provider>
    <View style={{ ...between, paddingBottom: 4 }}>
      <Pressable accessibilityRole="switch" accessibilityLabel="Play study and listening audio automatically"
        accessibilityState={{ checked: auto }} onPress={() => toggle(!auto)} style={{ ...row, minHeight: 46, gap: 7 }}>
        <View style={{ width: 52, height: 30, borderRadius: 18, backgroundColor: auto ? c.selection : c.line,
          padding: 3, alignItems: auto ? "flex-end" : "flex-start" }}>
          <View style={{ width: 24, height: 24, borderRadius: 14, backgroundColor: c.surface, alignItems: "center", justifyContent: "center" }}>
            <Speaker size={16} color={c.ink} />
          </View>
        </View>
        <T size={13}>Auto audio</T>
      </Pressable>
      <Tap onPress={() => { Keyboard.dismiss(); show(true); }} style={{ ...row, minHeight: 46, gap: 7 }}>
        <Sliders size={18} color={c.ink} /><T size={13}>Options</T>
      </Tap>
    </View>
    {options && <View style={[StyleSheet.absoluteFill, { justifyContent: "flex-end" }]}>
      <Pressable accessibilityLabel="Dismiss options" onPress={() => show(false)} style={[StyleSheet.absoluteFill, { backgroundColor: "#16152266" }]} />
      <View accessibilityViewIsModal onAccessibilityEscape={() => show(false)} style={{ backgroundColor: c.surface, padding: 20,
        borderTopLeftRadius: 24, borderTopRightRadius: 24, gap: 14 }}>
        <View style={between}><T size={21}>Lesson options</T>
          <Tap onPress={() => show(false)} style={{ padding: 12 }}><T color={c.positive}>Done</T></Tap>
        </View>
        <T>Playback speed</T>
        <View style={{ ...row, gap: 6 }}>
          {(["Default", "Slow", "Normal", "Fast"] as const).map((name,i) => {
            const rate = i || undefined;
            return <Tap key={name} selected={speed === rate} onPress={() => setSpeed(rate)}
              style={{ flex: 1, minHeight: 45, alignItems: "center", justifyContent: "center", borderRadius: 12, backgroundColor: speed === rate ? c.action : c.rail }}>
              <T size={13} color={speed === rate ? c.actionInk : c.ink}>{name}</T>
            </Tap>;
          })}
        </View>
        <Tap selected={count} onPress={() => showCount(!count)} style={{ ...between, minHeight: 46 }}>
          <T>Show remaining count</T>{count && <Check size={20} color={c.positive} />}
        </Tap>
        <Tap onPress={close} style={{ minHeight: 46, justifyContent: "center" }}><T color={c.accent}>Pause and save</T></Tap>
      </View>
    </View>}
  </KeyboardAvoidingView>;
}
