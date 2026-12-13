import React, { useState } from "react";
import { View } from "react-native";
import UserRound from "lucide-react-native/icons/user-round";
import type { AudioDialogue, JapaneseAudio, PlaybackRate } from "../supabase/functions/_shared/smart";
import { CourseAudio } from "./CourseAudio";
import { LoadingSpinner } from "./LoadingSpinner";
import { playableAudio } from "./audioPlayback";
import { LessonPanel, useLessonColors } from "./lesson/LessonUI";
import { T, row } from "./ui";

export function DialoguePlaybackPanel({ dialogue, whole, rate, enabled, interactive, onPlayed, rates, maxPlays, plays }: {
  dialogue: AudioDialogue; whole?: JapaneseAudio; rate: PlaybackRate; enabled: boolean; interactive: boolean;
  onPlayed?: (rate: PlaybackRate) => void; rates?: PlaybackRate[]; maxPlays?: number; plays?: number;
}) {
  const c = useLessonColors();
  const [line, activeLine] = useState<number>();
  const [loadingLine, setLoadingLine] = useState<string>();
  const clips = dialogue.lines.map(item => item.audio);
  const complete = clips.length > 0 && clips.every(playableAudio);
  const source = complete ? { source: "sequence" as const, lines: clips } : playableAudio(whole) ? whole : undefined;
  return <LessonPanel>
    {dialogue.lines.map((item, index) => <React.Fragment key={item.id}>
      <View style={{ ...row, gap: 10,
      borderRadius: 10, paddingHorizontal: 6, backgroundColor: line === index ? c.selected : undefined }}>
      <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants"
        style={{ width: 38, height: 38, borderRadius: 20, backgroundColor: c.interactive, alignItems: "center", justifyContent: "center" }}>
        <UserRound color={c.positive} size={18} />
      </View>
      <View style={{ flex: 1, paddingVertical: 8 }}><T bold>{item.speaker}</T>{line === index && <T size={12} color={c.positive}>Playing this line</T>}</View>
      {interactive && dialogue.allowLinePlayback && playableAudio(item.audio) &&
        <CourseAudio audio={item.audio} label={'Play line ' + (index + 1) + ', ' + item.speaker} initialRate={rate} fixedRate={rate} enabled={enabled} compact
          onStatus={status => setLoadingLine(previous => status.state === "preparing" || status.state === "ready" ? item.id : previous === item.id ? undefined : previous)} />}
      </View>
      {interactive && enabled && loadingLine === item.id && <LoadingSpinner label="Loading line audio…" />}
    </React.Fragment>)}
    {clips.some(clip => clip.source === "device") && <T size={13} color={c.muted}>Speaker roles share the device’s Japanese voice.</T>}
    <View style={{ borderTopWidth: 1, borderColor: c.line, paddingTop: 12 }}>
      {source ? <CourseAudio audio={source} label="Play entire dialogue" initialRate={rate} enabled={enabled} centered
        onPlayed={onPlayed} rates={rates} maxPlays={maxPlays} plays={plays}
        onStatus={status => activeLine(status.state === "playing" || status.state === "paused" ? status.line : undefined)} />
        : <T color={c.caution}>The complete dialogue audio is unavailable.</T>}
    </View>
  </LessonPanel>;
}
