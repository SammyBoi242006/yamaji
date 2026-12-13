import React, { useContext, useState } from "react";
import { Linking, View } from "react-native";
import Mic from "lucide-react-native/icons/mic";
import Square from "lucide-react-native/icons/square";
import { CourseAudio } from "./CourseAudio";
import { LoadingSpinner } from "./LoadingSpinner";
import { CourseMediaPreferences } from "./audio/preferences";
import { useShadowRecording } from "./audio/useShadowRecording";
import type { JapaneseAudio, PlaybackRate } from "../supabase/functions/_shared/smart";
import { T, Tap, row } from "./ui";
import { LessonPanel, useLessonColors } from "./lesson/LessonUI";

export function SpeakingPractice({ audio, enabled, initialRate }: { audio: JapaneseAudio; enabled: boolean; initialRate: PlaybackRate }) {
  const c = useLessonColors();
  const preferences = useContext(CourseMediaPreferences);
  const [modelPlaying, model] = useState(false);
  const recording = useShadowRecording(enabled && preferences.speaking);
  const inCapture = recording.state === "recording";
  const changing = ["requesting", "preparing", "stopping"].includes(recording.state);
  const recordLabel = inCapture ? "Stop recording" : recording.clip ? "Record again" : "Record my voice";
  const Icon = inCapture ? Square : Mic;
  return <View style={{ gap: 14 }}>
    <CourseAudio audio={audio} label="Model pronunciation" enabled={enabled && !inCapture && !changing}
      initialRate={initialRate} centered onStatus={status => model(["playing", "preparing", "ready", "paused"].includes(status.state))} />
    {preferences.speaking ? <>
      <View style={{ alignItems: "center", gap: 7 }}>
        <Tap label={recordLabel} disabled={!enabled || changing || modelPlaying} onPress={() => { void recording.record(); }}
          style={{ height: 70, width: 70, borderRadius: 36, backgroundColor: c.focus, alignItems: "center", justifyContent: "center" }}>
          <Icon size={27} color={c.cream} />
        </Tap>
        {changing ? <LoadingSpinner label={recording.state === "stopping" ? "Saving your recording…" : "Preparing microphone…"} />
          : <T size={14} bold color={c.caution}>{inCapture ? "Recording · " + recording.seconds + " s" : recordLabel}</T>}
      </View>
      {!!recording.clip && !inCapture && <LessonPanel>
        <T size={13} bold color={c.muted}>Your recording · {Math.round(recording.clip.seconds)} s</T>
        <CourseAudio audio={{ source: "local", uri: recording.clip.uri }} label="Listen and compare" enabled={enabled && !changing}
          fixedRate={1} centered />
        <Tap label="Discard recording" onPress={recording.discard} style={{ ...row, alignSelf: "center", minHeight: 44 }}>
          <T color={c.caution}>Discard recording</T>
        </Tap>
      </LessonPanel>}
      {!!recording.message && <View accessibilityLiveRegion="polite"><T color={c.caution}>{recording.message}</T></View>}
      {recording.settings && <Tap label="Open microphone settings" onPress={() => { void Linking.openSettings().catch(() => {}); }}
        style={{ ...row, minHeight: 44 }}><T bold>Open microphone settings</T></Tap>}
      <T size={13} color={c.muted}>Record to compare with the model. The clip stays on this device and is removed when you leave.</T>
    </> : <T size={13} color={c.muted}>Recording is turned off in your Learn preferences.</T>}
  </View>;
}
