import React, { useEffect, useState } from "react";
import { BackHandler, Keyboard, View } from "react-native";
import { TextInput } from "../theme/typography";
import { Button, T, Tap, row, useTheme } from "../ui";
import type { OnboardingProfile } from "../api";
import { Scout } from "../Valley";
import { LoadingSpinner } from "../LoadingSpinner";

export type Plan = Pick<OnboardingProfile, "display_name" | "target_level" | "daily_goal_minutes" | "preferred_subjects" | "onboarding_completed">;
const levels = ["N5", "N4", "N3", "N2", "N1"] as const;
const goals = [5, 10, 15, 20, 30] as const;
const subjects = [
  { key: "KANJI", title: "Kanji" },
  { key: "VOCABULARY", title: "Vocabulary" },
  { key: "GRAMMAR", title: "Grammar" },
] as const;

export function OnboardingScreen({
  initialName, draft, onBack,
  saving,
  error,
  onComplete,
}: {
  initialName: string; draft?: Plan; onBack?: () => void;
  saving: boolean;
  error: string;
  onComplete: (value: Plan) => void;
}) {
  const c = useTheme();
  const [name, setName] = useState(initialName);
  const [level, setLevel] = useState<(typeof levels)[number]>(draft?.target_level ?? "N5");
  const [goal, setGoal] = useState<(typeof goals)[number]>(goals.find(value => value === draft?.daily_goal_minutes) ?? 10);
  const [selected, setSelected] = useState<OnboardingProfile["preferred_subjects"]>(draft?.preferred_subjects ?? ["KANJI", "VOCABULARY", "GRAMMAR"]);
  const [step, setStep] = useState(draft ? 3 : 0);
  const pages = ["Your name", "Study level", "Focus", "Daily goal"];
  const headings = ["What should we call you?", "What’s your current level?", "What would you like to practise?", "How long will you practise each day?"];
  const hints = ["A first name or nickname is perfect.", "New to Japanese? Start with N5.", "Pick one or more subjects for your study profile.", "Choose a daily goal that fits your routine."];
  const enabled = !saving && !!name.trim() && (step !== 2 || selected.length > 0);
  function next() {
    if (!enabled) return;
    Keyboard.dismiss();
    if (step < 3) setStep(step + 1);
    else onComplete({ display_name: name.trim(), target_level: level, daily_goal_minutes: goal, preferred_subjects: selected, onboarding_completed: true });
  }
  useEffect(() => {
    const listener = BackHandler.addEventListener("hardwareBackPress", () => {
      if (saving) return true;
      if (!step) { onBack?.(); return !!onBack; }
      setStep(step - 1);
      return true;
    });
    return () => listener.remove();
  }, [step, saving, onBack]);
  function option(title: string, active: boolean, choose: () => void, detail?: string) {
    return <Tap key={title} selected={active} onPress={choose} style={{ ...row, minHeight: 54, paddingHorizontal: 16, borderRadius: 18, backgroundColor: active ? c.wash : c.surface, borderWidth: 1, borderColor: active ? c.accent : c.line }}>
      <T bold style={{ flex: 1 }}>{title}</T>
      {detail && <T size={13} color={c.muted}>{detail}</T>}
      <T bold color={c.accent}>{active ? "✓" : "○"}</T>
    </Tap>;
  }
  return (
    <View style={{ gap: 20, paddingBottom: 20 }}>
      <View style={{ ...row, justifyContent: "space-between" }}><T display size={24}>Yamaji</T><T size={13} color={c.muted}>{step + 1} of {pages.length}  ·  {pages[step]}</T></View>
      <View style={{ ...row, gap: 5 }}>{pages.map((page, i) => <View key={page} style={{ flex: 1, height: 8, borderRadius: 5, backgroundColor: i <= step ? c.accent : c.line }} />)}</View>
      {step === 0 && <View style={{ alignItems: "center" }}><Scout size={120}/></View>}
      <View style={{ gap: 8 }}>
        <T display size={35}>{headings[step]}</T>
        <T color={c.muted}>{hints[step]}</T>
      </View>
      <View style={{ gap: 8 }}>
        {step === 0 && <TextInput accessibilityLabel="Your name" value={name} onChangeText={setName} maxLength={80} autoCapitalize="words" placeholder="Your name" placeholderTextColor={c.muted} returnKeyType="next" onSubmitEditing={next} style={{ fontSize: 20, minHeight: 60, borderRadius: 18, borderWidth: 2, borderColor: c.accent, paddingHorizontal: 12, backgroundColor: c.surface, color: c.ink }} />}
        {step === 1 && levels.map((l, i) => option(l, level === l, () => setLevel(l), ["Foundations", "Elementary", "Intermediate", "Upper intermediate", "Advanced"][i]))}
        {step === 2 && subjects.map(({ key, title }) => option(title, selected.includes(key), () => setSelected(values => values.includes(key) ? values.filter(v => v !== key) : [...values, key])))}
        {step === 3 && goals.map(minutes => option(minutes + " minutes", goal === minutes, () => setGoal(minutes)))}
      </View>
      {!!error && <T color={c.accent}>{error}</T>}
      {saving && <LoadingSpinner label="Saving your study profile…" />}
      <View style={{ ...row, justifyContent: "space-between" }}>
        {step > 0 || onBack ? <Tap label="Previous step" disabled={saving} onPress={() => step ? setStep(step - 1) : onBack?.()} style={{ minHeight: 44, justifyContent: "center" }}><T bold>Back</T></Tap> : <View />}
        <Button title={saving ? "Saving…" : step === 3 ? onBack ? "Continue to login" : "Start learning" : "Continue"} disabled={!enabled} onPress={next} />
      </View>
    </View>
  );
}
