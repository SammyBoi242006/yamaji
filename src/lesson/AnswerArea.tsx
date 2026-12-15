import React, { useState } from "react";
import { Pressable, View } from "react-native";
import { TextInput } from "../theme/typography";
import Check from "lucide-react-native/icons/check";
import type { QuestionPresentation } from "../../supabase/functions/_shared/course";
import type { KanaInputMode, SmartAnswer, SmartAssignment } from "../../supabase/functions/_shared/smart";
import { allowsRomaji } from "../../supabase/functions/_shared/kanaInput";
import { Chips, row, T } from "../ui";
import { answerHintFor } from "./answerHint";
import { kanaPreview } from "./japaneseInput";
import { LessonPanel, useLessonColors } from "./LessonUI";

type Question = SmartAssignment["question"];
type InputModel = "choice" | "text" | "order" | "matching";
type InputProps = { question: Question; answer: SmartAnswer; change: (answer: SmartAnswer) => void; disabled: boolean;
  presentation?: QuestionPresentation; onTextFocus?: (focused: boolean) => void;
  inputMode?: KanaInputMode; chooseInput?: (mode: KanaInputMode) => void };

const singleKana = /^[\u3041-\u3096\u30a1-\u30fa]$/u;

function Option({ text, selected, press, label, disabled, axis, prefix }: {
  text: string; selected: boolean; press: () => void; label?: string; disabled: boolean; axis?: "grid" | "list"; prefix?: string;
}) {
  const c = useLessonColors();
  return <Pressable accessibilityRole="button" accessibilityLabel={label ?? text} accessibilityState={{ selected, disabled }}
    onPress={press} disabled={disabled} style={({ pressed }) => [{ ...row, minHeight: axis === "grid" ? 64 : 52, padding: 11, borderWidth: 1,
      borderColor: selected ? c.selection : c.line, borderRadius: 12, opacity: pressed ? 0.74 : 1,
      backgroundColor: selected ? c.selected : c.surface }, axis === "grid" && { flexBasis: "46%", flexGrow: 1 }]}>
    {!!prefix && <T size={13} color={c.muted}>{prefix}</T>}
    <T size={axis === "grid" ? 32 : 16} style={{ flex: 1, textAlign: axis === "grid" ? "center" : "left" }}>{text}</T>
    {selected && <Check size={17} color={c.positive} />}
  </Pressable>;
}

function Choice({ question, answer, change, disabled }: InputProps) {
  const options = question.options ?? [];
  const grid = options.length > 2 && options.length <= 6 && options.every(option => singleKana.test(option.text));
  return <View style={grid ? { ...row, flexWrap: "wrap", gap: 8 } : { gap: 9 }}>
    {options.map((option, i) => <Option key={option.id} text={option.text} selected={option.id === answer}
      disabled={disabled} axis={grid ? "grid" : "list"} prefix={grid ? undefined : String.fromCharCode(65 + i)} press={() => change(option.id)} />)}
  </View>;
}

const modeLabels = { native: "Keyboard", "romaji-hiragana": "Romaji → ひらがな", "romaji-katakana": "Romaji → カタカナ", "kana-keys": "Kana keys" } as const;

function Typed({ question, answer, change, disabled, onTextFocus, inputMode = "native", chooseInput }: InputProps) {
  const c = useLessonColors();
  const sentence = question.responseStyle === "japanese-sentence";
  const [focused, focus] = useState(false);
  const raw = typeof answer === "string" ? answer : "";
  const keys = inputMode === "kana-keys";
  const answerHint = answerHintFor(question, inputMode);
  const modes = (Object.keys(modeLabels) as KanaInputMode[]).filter(mode => mode === "kana-keys" ? !!question.kanaKeys?.length : allowsRomaji(question.assistedKana, mode));
  return <View style={{ gap: 7 }}>
    {!!chooseInput && modes.length > 1 && !disabled && <Chips items={modes.map(mode => modeLabels[mode])}
      value={modeLabels[inputMode]} choose={label => {
        const mode = modes.find(item => modeLabels[item] === label);
        if (mode) chooseInput(mode);
      }} />}
    <T bold size={14} color={c.positive}>{answerHint}</T>
    {keys ? <LessonPanel style={{ minHeight: 57 }}>
      <View accessibilityLiveRegion="polite"><T size={22}>{raw || "Choose kana"}</T></View>
      {!disabled && <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
        {question.kanaKeys?.map(glyph => <Option key={glyph} text={glyph} disabled={false} selected={false} press={() => change(raw + glyph)} />)}
        <Option text="Delete" disabled={false} selected={false} press={() => change(Array.from(raw).slice(0, -1).join(""))} />
      </View>}
    </LessonPanel> : <TextInput accessibilityLabel={answerHint} testID="course-answer"
      value={raw} onChangeText={change} autoCapitalize="none" autoCorrect={false}
      editable={!disabled} maxLength={240} multiline={sentence} scrollEnabled
      onFocus={() => { focus(true); onTextFocus?.(true); }} onBlur={() => { focus(false); onTextFocus?.(false); }}
      placeholder="Type your answer" placeholderTextColor={c.muted}
      style={{ minHeight: sentence ? 115 : 57, maxHeight: 186, backgroundColor: c.surface, borderColor: focused ? c.selection : c.line,
        borderWidth: focused ? 2 : 1, borderRadius: 13, padding: 13, color: c.ink, fontSize: sentence ? 23 : 20,
        textAlignVertical: sentence ? "top" : "center" }} />}
    {keys ? <T size={13} color={c.muted}>Kana keys · assisted practice</T>
      : inputMode !== "native" ? <View style={{ gap: 4 }}><T size={13} color={c.muted}>Kana preview · assisted practice</T>
      {!!raw && <T size={20} bold>{kanaPreview(raw, inputMode)}</T>}</View>
      : sentence && <T size={13} color={c.muted}>Add Japanese in your device’s keyboard settings to type kana and choose kanji.</T>}
  </View>;
}

function Construction({ question, answer, change, disabled }: InputProps) {
  const c = useLessonColors();
  const ordered = Array.isArray(answer) ? answer : [];
  const options = question.options ?? [];
  const picked = ordered.flatMap(id => options.filter(option => option.id === id));
  return <>
    <LessonPanel style={{ minHeight: 96 }}>
      <View style={{ ...row, flexWrap: "wrap", gap: 7 }}>
        {picked.length ? picked.map((tile, i) => <Option key={tile.id} text={tile.text} selected disabled={disabled}
          label={'Remove ' + tile.text + ', position ' + (i + 1)} press={() => change(ordered.filter(id => id !== tile.id))} />)
          : <T color={c.muted}>Your sentence appears here.</T>}
      </View>
    </LessonPanel>
    <View style={{ ...row, flexWrap: "wrap", gap: 7 }}>
      {options.filter(option => !ordered.includes(option.id)).map(option => <Option key={option.id} text={option.text}
        selected={false} disabled={disabled} label={'Add ' + option.text} press={() => change([...ordered, option.id])} />)}
    </View>
    {!!picked.length && <Pressable accessibilityRole="button" onPress={() => change([])} disabled={disabled}
      style={{ alignSelf: "flex-start", minHeight: 44, justifyContent: "center" }}><T color={c.accent} bold>Reset sentence</T></Pressable>}
  </>;
}

function Matching({ question, answer, change, disabled, presentation }: InputProps) {
  const c = useLessonColors();
  const cues = presentation?.kind === "matching" ? presentation.cues : [];
  const choices = question.options ?? [];
  const [cue, selectCue] = useState<number>();
  const pairs = Array.isArray(answer) ? answer : [];
  function match(id: string) {
    if (cue === undefined) return;
    const next = cues.map((_, index) => index === cue ? id : pairs[index] === id ? "" : pairs[index] ?? "");
    change(next);
    selectCue(undefined);
  }
  return <>
    <T color={c.muted}>Choose a prompt, then choose its match. You can replace any pairing before checking.</T>
    <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 9 }}>
      <View style={{ flex: 1, gap: 7 }}>{cues.map((label, i) => {
        const matched = choices.find(option => option.id === pairs[i])?.text;
        const text = matched ? label + " → " + matched : label;
        return <Option key={i} text={text} selected={cue === i} disabled={disabled} label={text} press={() => selectCue(i)} />;
      })}</View>
      <View style={{ flex: 1, gap: 7 }}>{choices.map(choice => <Option key={choice.id} text={choice.text}
        selected={pairs.includes(choice.id)} disabled={disabled || cue === undefined} press={() => match(choice.id)} />)}</View>
    </View>
    {pairs.some(Boolean) && <Pressable accessibilityRole="button" disabled={disabled} onPress={() => { change([]); selectCue(undefined); }}
      style={{ alignSelf: "flex-start", minHeight: 44, justifyContent: "center" }}><T color={c.accent} bold>Reset matches</T></Pressable>}
  </>;
}

function validTiles(question: Question, answer: SmartAnswer) {
  return Array.isArray(answer) && answer.length > 0 && answer.length === question.options?.length && new Set(answer).size === answer.length &&
    answer.every(id => !!id && question.options?.some(option => option.id === id));
}

const inputRegistry: Record<InputModel, { View: React.ComponentType<InputProps>; ready: (question: Question, answer: SmartAnswer) => boolean }> = {
  choice: { View: Choice, ready: (question, answer) => !!question.options?.some(option => option.id === answer) },
  text: { View: Typed, ready: (_, answer) => typeof answer === "string" && !!answer.trim() },
  order: { View: Construction, ready: validTiles },
  matching: { View: Matching, ready: validTiles },
};

export function inputModel(question: Question, presentation?: QuestionPresentation) {
  if (presentation?.kind === "matching") {
    return question.input === "order" && presentation.cues.length > 0 && presentation.cues.length === question.options?.length
      ? inputRegistry.matching : undefined;
  }
  if (!Object.hasOwn(inputRegistry, question.input) || question.input !== "text" && !question.options?.length) return;
  return inputRegistry[question.input];
}

export function formatResponse(question: Question, answer: SmartAnswer | null, presentation?: QuestionPresentation) {
  const text = (id: string) => question.options?.find(option => option.id === id)?.text ?? "";
  if (Array.isArray(answer)) {
    if (presentation?.kind === "matching") return answer.map((id, i) => presentation.cues[i] + " → " + text(id)).join("\n");
    return answer.map(text).join("");
  }
  return answer === null ? "" : question.input === "choice" ? text(answer) : answer;
}
