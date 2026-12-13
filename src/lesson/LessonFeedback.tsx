import React, { useState } from "react";
import { View } from "react-native";
import Svg, { Circle, Path } from "react-native-svg";
import CheckCircle2 from "lucide-react-native/icons/circle-check";
import Info from "lucide-react-native/icons/info";
import type { CourseRun } from "../../supabase/functions/_shared/course";
import { skillLabels, type SmartFeedback } from "../../supabase/functions/_shared/smart";
import { TranscriptFeedback } from "../CourseAudio";
import { T, row } from "../ui";
import { JapaneseText, LessonAction, LessonPanel, useLessonColors } from "./LessonUI";

export function feedbackTitle(value: SmartFeedback) {
  if (value.match === "recorded") return "Response recorded";
  if (value.status === "correct") {
    if (value.match === "contextual_equivalent") return "Correct meaning";
    if (["japanese_variant", "kana_variant", "curated_variant", "romaji"].includes(value.match)) return "Correct · accepted alternative";
    return "Correct";
  }
  if (value.status === "partially_correct") return "Partly demonstrated";
  if (value.status === "incorrect") return "Not quite";
  if (value.status === "skipped") return "Question skipped";
  if (value.status === "invalid_question") return "Evaluation unavailable";
  return "This answer could not be confirmed";
}

function comparableDifference(original: string, expected: string) {
  if (!/[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}]/u.test(original) || !/[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}]/u.test(expected)) return;
  const a = Array.from(original);
  const b = Array.from(expected);
  const limit = Math.min(a.length, b.length);
  let prefix = 0;
  let suffix = 0;
  while (prefix < limit && a[prefix] === b[prefix]) prefix++;
  while (prefix + suffix < limit && a[a.length - suffix - 1] === b[b.length - suffix - 1]) suffix++;
  if (prefix + suffix === 0 || a.length - prefix - suffix > 8 || b.length - prefix - suffix > 8) return;
  return { original: a, expected: b, prefix, suffix };
}

function FeedbackForm({ text, parts, size }: { text: string; parts?: { glyphs: string[]; prefix: number; suffix: number }; size: number }) {
  const c = useLessonColors();
  if (!parts) return <JapaneseText content={text} size={size} />;
  const end = parts.glyphs.length - parts.suffix;
  return <T size={size} bold style={{ lineHeight: size * 1.43 }}>
    {parts.glyphs.slice(0, parts.prefix).join("")}
    <T size={size} bold color={c.cream} style={{ backgroundColor: c.focus }}>{parts.glyphs.slice(parts.prefix, end).join("")}</T>
    {parts.glyphs.slice(end).join("")}
  </T>;
}

export function FeedbackPanel({ value, original, readings }: { value: SmartFeedback; original?: string; readings: boolean }) {
  const c = useLessonColors();
  const correct = value.status === "correct";
  const deferred = value.match === "recorded";
  const corrective = value.status === "incorrect" || value.status === "partially_correct";
  const Icon = correct ? CheckCircle2 : Info;
  const tint = correct ? c.positive : corrective ? c.caution : c.muted;
  const response = original ?? (typeof value.original === "string" ? value.original : "");
  const diff = corrective && value.confidence >= 0.9 && value.match !== "choice" && value.match !== "order"
    ? comparableDifference(response, value.expected) : undefined;
  return <LessonPanel style={{ backgroundColor: corrective ? c.correction : correct ? c.selected : c.raised }}>
    <View style={row} accessibilityLiveRegion="polite"><Icon size={20} color={tint} /><T bold size={19}>{feedbackTitle(value)}</T></View>
    {!deferred && <>
      {!!response && (corrective || value.status === "uncertain" || ["japanese_variant", "curated_variant"].includes(value.match)) &&
        <View style={{ gap: 3 }}><T size={13} color={tint}>Your response</T>
          <FeedbackForm text={response} parts={diff && { glyphs: diff.original, prefix: diff.prefix, suffix: diff.suffix }} size={21} />
        </View>}
      {!!value.expected && <View style={{ gap: 3 }}>
        <T size={13} color={tint}>{value.match === "contextual_equivalent" && /[ぁ-んァ-ヶ一-龯]/u.test(value.expected) ? "Japanese reference" : "Reference answer"}</T>
        <FeedbackForm text={value.expected} parts={diff && { glyphs: diff.expected, prefix: diff.prefix, suffix: diff.suffix }} size={25} />
        {readings && !!value.reading && <T color={tint}>{value.reading}</T>}
      </View>}
      {!!value.explanation && <T size={16} style={{ lineHeight: 24 }}>{value.explanation}</T>}
      {!!value.correction && value.correction !== value.explanation &&
        <View style={{ borderTopWidth: 1, borderColor: c.line, paddingTop: 10 }}><T size={15}>{value.correction}</T></View>}
      {value.match === "contextual_equivalent" && <T size={13} color={tint}>This response demonstrated meaning.</T>}
      {!!value.inputMode && value.inputMode !== "native" && <T size={13} color={tint}>{value.inputMode === "kana-keys"
        ? "Kana keys were used. This response was assisted." : "Romaji conversion was used. Kana production was assisted."}</T>}
      {!!value.educational?.pairs?.length && <View style={{ gap: 4 }}>
        {value.educational.pairs.map(pair => <T key={pair.cue} color={tint}>{pair.cue} → {pair.response || "—"} · {pair.correct ? "Matched" : "Revisit"}</T>)}
      </View>}
      {value.audio && <TranscriptFeedback audio={value.audio} />}
    </>}
  </LessonPanel>;
}

export function LessonSummary({ run, readings }: { run: CourseRun; readings: boolean }) {
  const c = useLessonColors();
  const [review, setReview] = useState(false);
  const result = run.result!;
  const due = run.review?.flatMap(line => line.feedback.item?.due ? [line.feedback.item.due] : []).sort()[0];
  const demonstrated = result.demonstrated.filter(id => !!run.objectiveNames?.[id]);
  const revisit = result.needsWork.filter(id => !!run.objectiveNames?.[id]);
  return <>
    <View style={{ alignItems: "center", gap: 10, paddingVertical: 11 }}>
      <View importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        <Svg width={169} height={124} viewBox="0 0 170 126">
          <Circle cx={86} cy={62} r={55} fill={c.raised} stroke={c.selection} strokeWidth={1} />
          <Circle cx={130} cy={26} r={14} fill={c.accent} />
          <Path d="M24 99 71 32 96 63 115 48 153 99Z" fill={c.selection} />
          <Path d="m58 51 13-19 17 20-12-3-6 8-4-8Z" fill={c.cream} />
          <Path d="M17 105 Q88 92 158 105" fill="none" stroke={c.positive} strokeWidth={2} />
        </Svg>
      </View>
      <View accessibilityRole="header"><T size={32} bold style={{ textAlign: "center" }}>
        {result.passed ? run.preview && run.target === "checkpoint:first-sounds" ? "Your first Japanese sounds."
          : run.kind === "lesson" ? "One step higher." : "Assessment passed" : "A step to revisit"}
      </T></View>
      <T color={c.muted} style={{ textAlign: "center" }}>{result.passed && run.kind === "lesson" ? "Lesson complete · " : ""}{run.title}</T>
      {result.passed && run.preview && run.target === "checkpoint:first-sounds" &&
        <T color={c.muted} style={{ textAlign: "center" }}>You've taken your first step towards reading Japanese.</T>}
    </View>
    {result.total > 0 && <View style={{ ...row, flexWrap: "wrap" }}>
      <LessonPanel style={{ flex: 1, minWidth: 118 }}><T size={28} bold color={c.positive}>{result.accuracy}%</T><T color={c.muted}>Scored accuracy</T></LessonPanel>
      <LessonPanel style={{ flex: 1, minWidth: 118 }}><T size={28} bold color={c.positive}>{result.correct}/{result.total}</T><T color={c.muted}>Correct responses</T></LessonPanel>
    </View>}
    {!!result.unverified?.length && <LessonPanel>
      <T bold>Listening remains unverified</T>
      <T color={c.muted}>Reviewed audio is pending. Your other results are saved.</T>
    </LessonPanel>}
    {!!result.sections?.length && <LessonPanel>
      <T bold>Assessment coverage</T>
      {result.sections.map(section => <View key={section.title} style={{ ...row, flexWrap: "wrap", justifyContent: "space-between" }}>
        <T style={{ flex: 1, minWidth: 120 }}>{section.title}</T>
        <T color={c.muted}>{section.total ? section.demonstrated + "/" + section.total + " verified" : ""}{section.unverified
          ? (section.total ? " · " : "") + section.unverified + " audio pending" : ""}</T>
      </View>)}
    </LessonPanel>}
    {!!demonstrated.length && !result.sections?.length && <View style={{ gap: 9 }}><T size={14} bold color={c.muted}>Objectives demonstrated</T>
      {demonstrated.map(id => <View key={id} style={{ ...row, alignItems: "flex-start" }}>
        <CheckCircle2 size={18} color={c.positive} /><T size={16} style={{ flex: 1 }}>{run.objectiveNames?.[id]}</T>
      </View>)}</View>}
    {!!revisit.length && <LessonPanel style={{ backgroundColor: c.correction }}><T size={14} bold color={c.caution}>Next focus</T>
      {revisit.map(id => <T size={16} key={id}>{run.objectiveNames?.[id]}</T>)}</LessonPanel>}
    {result.learning && (result.learning.independent > 0 || result.learning.recognition > 0 || result.learning.assisted > 0 || !!result.learning.focus) &&
      <LessonPanel><T bold>Practice evidence</T>
        {!!result.learning.recognition && <T>{result.learning.recognition} recognition responses</T>}
        {!!result.learning.independent && <T>{result.learning.independent} independent written responses</T>}
        {!!result.learning.assisted && <T>{result.learning.assisted} responses with support</T>}
        {!!result.learning.delayed && <T>{result.learning.delayed} successful responses after a delay</T>}
        {!!result.learning.focus && <T color={c.muted}>{result.learning.focus.message}</T>}
      </LessonPanel>}
    {!!result.skills?.length && <View style={{ gap: 8 }}><T bold>Assessment skills</T>
      {result.skills.map(item => <T key={item.skill}>{skillLabels[item.skill]} · {item.correct}/{item.total}{item.independent ? ' · ' + item.independent + ' independent' : ""}</T>)}
    </View>}
    {!!due && <T size={13} color={c.muted}>Next scheduled review · {new Date(due).toLocaleString()}</T>}
    {!!run.review?.length && <LessonAction secondary title={review ? "Hide answer review" : "Review responses"} press={() => setReview(value => !value)} />}
    {review && run.review?.map((item, index) => <View key={index} style={{ gap: 8 }}>
      <T bold>{item.prompt}</T><FeedbackPanel value={item.feedback} original={item.answerText ?? ""} readings={readings} />
    </View>)}
  </>;
}
