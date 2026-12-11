import React, { useEffect, useRef, useState, type ReactNode } from "react";
import { AccessibilityInfo, Animated, Easing, Pressable, View, type StyleProp, type ViewStyle } from "react-native";
import type { CourseRun, JapaneseSegment } from "../../supabase/functions/_shared/course";
import X from "lucide-react-native/icons/x";
import { dark, T, row, useTheme } from "../ui";

export function useLessonColors() {
  const c = useTheme();
  const night = c.bg === dark.bg;
  return { ...c, raised: night ? "#26392D" : "#E7EDE0", interactive: night ? "#304538" : "#ECF0E6",
    selected: night ? "#3B5741" : "#DCE8D6", selection: night ? "#ABC8A1" : "#4B7154",
    positive: night ? "#B9D6AF" : "#345B3D", correction: night ? "#49392C" : c.wash,
    caution: night ? "#EBC5A6" : "#79432E", action: night ? "#DCE7D1" : c.button,
    actionInk: night ? "#223629" : c.onButton, focus: night ? "#9A5036" : c.accent, cream: "#FFF8E8",
  };
}

export function useReducedMotion() {
  const [reduced, set] = useState(true);
  useEffect(() => {
    let live = true;
    void AccessibilityInfo.isReduceMotionEnabled().then(value => { if (live) set(value); }).catch(() => {});
    const listener = AccessibilityInfo.addEventListener("reduceMotionChanged", set);
    return () => { live = false; listener.remove(); };
  }, []);
  return reduced;
}

export function LessonEntrance({ reduced, children }: { reduced: boolean; children: ReactNode }) {
  const fade = useRef(new Animated.Value(reduced ? 1 : 0)).current;
  useEffect(() => {
    if (reduced) { fade.setValue(1); return; }
    fade.setValue(0);
    const motion = Animated.timing(fade, { toValue: 1, duration: 190, easing: Easing.out(Easing.quad), useNativeDriver: true });
    motion.start();
    return () => motion.stop();
  }, [fade, reduced]);
  return <Animated.View style={{ gap: 16, opacity: fade,
    transform: [{ translateY: fade.interpolate({ inputRange: [0, 1], outputRange: [5, 0] }) }] }}>{children}</Animated.View>;
}

export function LessonAction({ title, press, disabled, secondary, style }: {
  title: string; press: () => void; disabled?: boolean; secondary?: boolean; style?: StyleProp<ViewStyle>;
}) {
  const c = useLessonColors();
  return <Pressable accessibilityRole="button" accessibilityState={{ disabled: !!disabled }} disabled={disabled} onPress={press}
    style={({ pressed }) => [{ minHeight: secondary ? 45 : 54, alignItems: "center", justifyContent: "center", borderRadius: 13,
      paddingHorizontal: 13, paddingVertical: 10, backgroundColor: secondary ? c.raised : c.action, opacity: disabled ? 0.55 : pressed ? 0.82 : 1 }, style]}>
    <T size={16} color={secondary ? c.ink : c.actionInk} bold style={{ textAlign: "center" }}>{title}</T>
  </Pressable>;
}

export function LessonPanel({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const c = useLessonColors();
  return <View style={[{ backgroundColor: c.raised, padding: 16, borderRadius: 18, gap: 12 }, style]}>{children}</View>;
}

export function ActivityInstruction({ label, title, instruction }: { label: string; title: string; instruction?: string }) {
  const c = useLessonColors();
  return <View style={{ gap: 8 }}>
    <T color={c.accent} size={13} style={{ fontWeight: "600" }}>{label}</T>
    <View accessibilityRole="header"><T size={27} bold>{title}</T></View>
    {!!instruction && <T size={16} color={c.muted} style={{ lineHeight: 24 }}>{instruction}</T>}
  </View>;
}

export function JapaneseText({ content, readings = false, size = 30, centered, inspect, selected }: {
  content: string | JapaneseSegment[]; readings?: boolean; size?: number; centered?: boolean;
  inspect?: (index: number) => void; selected?: number;
}) {
  const c = useLessonColors();
  if (typeof content === "string") return <T size={size} bold style={{ lineHeight: size * 1.43, textAlign: centered ? "center" : "left" }}>{content}</T>;
  return <View style={{ ...row, flexWrap: "wrap", alignItems: "flex-end", justifyContent: centered ? "center" : "flex-start", columnGap: 3, rowGap: 5 }}>
    {content.map((segment, index) => {
      const highlight = segment.target || selected === index;
      const style = { maxWidth: "100%" as const, paddingHorizontal: highlight ? 5 : 1, borderRadius: 7, alignItems: "center" as const,
        backgroundColor: highlight ? c.focus : "transparent" };
      const ink = highlight ? c.cream : c.ink;
      const word = <>
        {readings && !!segment.reading && <T size={Math.max(12, Math.floor(size * 0.48))} color={highlight ? ink : c.muted}>{segment.reading}</T>}
        <T size={size} bold color={ink} style={{ lineHeight: size * 1.32 }}>{segment.text}</T>
      </>;
      return inspect && segment.note ? <Pressable key={index} accessibilityRole="button"
        accessibilityLabel={readings && segment.reading ? segment.text + ", " + segment.reading : segment.text}
        accessibilityHint="Show how this part works" accessibilityState={{ selected: selected === index }}
        onPress={() => inspect(index)} style={[style, { minHeight: 44, justifyContent: "center" }]}>{word}</Pressable>
        : <View key={index} style={style}>{word}</View>;
    })}
  </View>;
}

export function lessonProgress(run?: CourseRun) {
  if (!run) return { text: "", value: undefined };
  if (run.result) return { text: "Finished", value: 1 };
  if (run.document && run.blockCount > 0) return { text: (run.block + 1) + "/" + run.blockCount, value: (run.block + 1) / run.blockCount, label: "Instruction" };
  if (run.kind !== "lesson" && run.budget > 0) return { text: run.completed + "/" + run.budget, value: run.completed / run.budget, label: "Assessment responses" };
  const practice = run.practiceProgress;
  if (practice && practice.total > 0) return { text: practice.reinforcement ? "Extra practice" : practice.completed + "/" + practice.total,
    value: practice.completed / practice.total, label: "Core practice" };
  return { text: run.completed ? run.completed + " recorded" : "Practice", value: undefined };
}

export function LessonHeader({ run, exit, reduced }: { run?: CourseRun; exit: () => void; reduced: boolean }) {
  const c = useLessonColors();
  const { text, value, label } = lessonProgress(run);
  const fraction = useRef(new Animated.Value(value ?? 0)).current;
  useEffect(() => {
    const next = Math.min(1, Math.max(0, value ?? 0));
    if (reduced) { fraction.setValue(next); return; }
    const motion = Animated.timing(fraction, { toValue: next, duration: 180, useNativeDriver: false });
    motion.start();
    return () => motion.stop();
  }, [fraction, reduced, value]);
  return <View style={{ ...row, paddingVertical: 3, minHeight: 54 }}>
    <Pressable onPress={exit} accessibilityRole="button" accessibilityLabel="Close lesson"
      style={({ pressed }) => ({ width: 44, height: 46, alignItems: "center", justifyContent: "center", opacity: pressed ? 0.6 : 1 })}>
      <X size={20} color={c.muted} />
    </Pressable>
    <View style={{ flex: 1, gap: 3 }}>
      {!!label && <T size={11} color={c.muted}>{label}</T>}
      {value !== undefined && <View accessibilityRole="progressbar" accessibilityLabel={label ?? "Lesson progress"}
        accessibilityValue={{ min: 0, max: 100, now: Math.round(100 * Math.min(1, value)) }}
        style={{ height: 6, borderRadius: 10, backgroundColor: c.line, overflow: "hidden" }}>
        <Animated.View style={{ height: 6, borderRadius: 10, backgroundColor: c.selection,
          width: fraction.interpolate({ inputRange: [0, 1], outputRange: ["0%", "100%"] }) }} />
      </View>}
    </View>
    {!!text && <T size={13} color={c.muted} style={{ maxWidth: 120, textAlign: "right", fontVariant: ["tabular-nums"] }}>{text}</T>}
  </View>;
}
