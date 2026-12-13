import React, { useContext, useEffect, useRef, useState } from "react";
import { View } from "react-native";
import Volume2 from "lucide-react-native/icons/volume-2";
import Pause from "lucide-react-native/icons/pause";
import Square from "lucide-react-native/icons/square";
import RotateCcw from "lucide-react-native/icons/rotate-ccw";
import type { AudioExercise, PlaybackRate, SmartFeedback } from "../supabase/functions/_shared/smart";
import { preloadCourseAudio, startCoursePlayback, type Playback, type PlaybackSource, type PlaybackStatus } from "./audioPlayback";
import { CourseMediaPreferences } from "./audio/preferences";
import { useLessonColors } from "./lesson/LessonUI";
import { LoadingSpinner } from "./LoadingSpinner";
import { Chips, Label, T, Tap, row, useTheme } from "./ui";

const labels: Record<AudioExercise["kind"], string> = {
  "audio-recognition": "Sound recognition", "word-recognition": "Word recognition", "audio-meaning": "Listen for meaning",
  "sound-discrimination": "Sound discrimination", listening: "Sentence comprehension", "dialogue-listening": "Conversation",
  "practical-listening": "Listen for details", "appropriate-response": "Choose a response", dictation: "Dictation",
};
export function audioExerciseLabel(exercise: AudioExercise) { return labels[exercise.kind]; }

const exactRates = { 0.5: "0.5×", 0.75: "0.75×", 1: "1×" };
const voiceRates = { 0.5: "Very slow", 0.75: "Slow", 1: "Normal" };
const defaultRates: PlaybackRate[] = [0.5, 0.75, 1];
const active = (state: PlaybackStatus["state"]) => ["preparing", "ready", "playing", "paused"].includes(state);
const clock = (seconds: number) => Math.floor(seconds / 60) + ":" + String(Math.floor(seconds % 60)).padStart(2, "0");

function audioKey(audio: PlaybackSource): string {
  if (audio.source === "sequence") return JSON.stringify(audio.lines.map(audioKey));
  if (audio.source === "instruction") return audioKey(audio.preferred) + "/" + audioKey(audio.fallback);
  if (audio.source === "device") return "voice:" + audio.script;
  if (audio.source === "local") return audio.uri;
  return audio.id + ":" + audio.version;
}

export function CourseAudio({ audio, label = "Play Japanese", initialRate = 1, enabled = true, autoplay = false, onPlayed, fixedRate, centered,
  onStatus, immersive, rates, maxPlays, plays = 0, compact }: {
  audio: PlaybackSource; label?: string; initialRate?: PlaybackRate; enabled?: boolean; autoplay?: boolean;
  onPlayed?: (rate: PlaybackRate) => void; onStatus?: (status: PlaybackStatus) => void; fixedRate?: PlaybackRate; centered?: boolean;
  immersive?: boolean; rates?: PlaybackRate[]; maxPlays?: number; plays?: number; compact?: boolean;
}) {
  const c = useLessonColors();
  const { download } = useContext(CourseMediaPreferences);
  const choices = rates?.length ? rates : defaultRates;
  const [speed, setSpeed] = useState<PlaybackRate>(choices.includes(initialRate) ? initialRate : choices[0]);
  const [status, setStatus] = useState<PlaybackStatus>({ state: "idle" });
  const [played, markPlayed] = useState(false);
  const player = useRef<Playback | undefined>(undefined);
  const session = useRef(0);
  const lastAutoplay = useRef<string | undefined>(undefined);
  const key = audioKey(audio);
  const callback = useRef({ onPlayed, onStatus });
  callback.current = { onPlayed, onStatus };
  const source = useRef(audio);
  source.current = audio;
  const atLimit = maxPlays !== undefined && plays >= maxPlays;

  function play() {
    if (!enabled || atLimit) return;
    const request = ++session.current;
    void player.current?.stop();
    const rate = fixedRate ?? speed;
    player.current = startCoursePlayback(source.current, rate, value => {
      if (request !== session.current) return;
      setStatus(value);
      callback.current.onStatus?.(value);
    }, () => {
      if (request !== session.current) return;
      markPlayed(true);
      callback.current.onPlayed?.(rate);
    }, download);
  }

  function stop() {
    ++session.current;
    void player.current?.stop();
    player.current = undefined;
    setStatus({ state: "idle" });
    callback.current.onStatus?.({ state: "idle" });
  }

  useEffect(() => {
    setStatus({ state: "idle" });
    callback.current.onStatus?.({ state: "idle" });
    markPlayed(false);
    if (enabled) preloadCourseAudio(source.current, download);
    return () => { ++session.current; void player.current?.stop(); player.current = undefined; };
  }, [key, enabled, download]);
  useEffect(() => {
    if (enabled && autoplay && lastAutoplay.current !== key) { lastAutoplay.current = key; play(); }
  }, [key, enabled, autoplay]);

  const playing = status.state === "playing";
  const loading = status.state === "preparing" || status.state === "ready";
  const canPause = !!player.current?.togglePause;
  const title = loading ? "Cancel playback" : playing ? canPause ? "Pause audio" : "Stop audio" :
    status.state === "paused" ? "Resume audio" : label;
  const Icon = playing && canPause ? Pause : playing || loading ? Square : Volume2;
  const speech = audio.source === "device" || audio.source === "instruction" || audio.source === "sequence" && audio.lines.some(line => line.source === "device");
  const rateNames = speech ? voiceRates : exactRates;
  const timeline = status.duration && status.position !== undefined && Number.isFinite(status.position) ?
    { progress: Math.max(0, Math.min(1, status.position / status.duration)), position: status.position, duration: status.duration } : undefined;
  return <View style={{ gap: 9, width: centered || immersive ? "100%" : undefined, alignItems: centered || immersive ? "center" : undefined }}>
    <View style={{ ...row, flexWrap: "wrap", justifyContent: centered || immersive ? "center" : undefined }}>
      <Tap label={title} disabled={!enabled || atLimit && !active(status.state)} onPress={() => {
        if ((playing || status.state === "paused") && canPause) player.current?.togglePause?.();
        else if (playing || loading) stop();
        else play();
      }} style={{ ...row, minHeight: immersive ? 76 : 46, minWidth: immersive ? 76 : 46, justifyContent: "center",
        paddingHorizontal: immersive || compact ? 0 : 14, borderRadius: immersive ? 40 : 24, backgroundColor: immersive ? c.focus : c.wash }}>
        <Icon size={immersive ? 31 : 20} color={immersive ? c.cream : c.accent} />
        {!immersive && !compact && <T bold>{title}</T>}
      </Tap>
      {!compact && (played || canPause && (playing || status.state === "paused")) && <Tap label="Replay audio" disabled={!enabled || atLimit}
        onPress={play} style={{ ...row, minHeight: 46, paddingHorizontal: 11, borderRadius: 23, backgroundColor: c.interactive }}>
        <RotateCcw size={17} color={c.ink} /><T size={14}>Replay</T>
      </Tap>}
    </View>
    {loading && !compact && <LoadingSpinner label="Loading audio…" />}
    {immersive && !loading && <T size={14} color={c.muted}>{playing ? "Playing" : status.state === "paused" ? "Paused" : played ? "Listen again" : label}</T>}
    {!compact && timeline && <View style={{ gap: 4, width: "100%" }}>
      <View accessibilityRole="progressbar" accessibilityLabel="Audio playback progress" accessibilityValue={{ min: 0, max: 100, now: Math.floor(timeline.progress * 100) }}
        style={{ height: 5, borderRadius: 3, backgroundColor: c.line, overflow: "hidden" }}>
        <View style={{ height: 5, borderRadius: 3, width: (timeline.progress * 100) + "%", backgroundColor: c.selection }} />
      </View>
      <T size={12} color={c.muted}>{clock(timeline.position)} / {clock(timeline.duration)}</T>
    </View>}
    {!compact && fixedRate === undefined && (choices.length > 1 ?
      <Chips items={choices.map(value => rateNames[value])} value={rateNames[speed]} choose={name => {
        const next = choices.find(value => rateNames[value] === name);
        if (next !== undefined) { stop(); setSpeed(next); }
      }} /> : <T size={13} color={c.muted}>{rateNames[choices[0]]} playback</T>)}
    {atLimit && <T size={13} color={c.muted}>Playback limit reached for this question.</T>}
    {!!status.message && <View accessibilityLiveRegion="polite"><T size={13} color={c.caution}>{status.message}</T></View>}
  </View>;
}

export function TranscriptFeedback({ audio }: { audio: NonNullable<SmartFeedback["audio"]> }) {
  const c = useTheme();
  return <View style={{ gap: 8 }}>
    <Label>TRANSCRIPT</Label>
    {audio.lines?.length ? audio.lines.map(line => <View key={line.id} style={{ gap: 3 }}>
      <T bold size={13} color={c.muted}>{line.speaker}</T><T size={19}>{line.transcript}</T><T color={c.muted}>{line.translation}</T>
    </View>) : <><T size={19}>{audio.transcript}</T><T color={c.muted}>{audio.meaning}</T></>}
    {audio.assisted && <T size={13} color={c.muted}>Completed with the transcript.</T>}
  </View>;
}
