import { createAudioPlayer, setAudioModeAsync, type AudioSource } from "expo-audio";
import { AppState } from "react-native";
import * as Speech from "expo-speech";
import { japaneseVoice } from "./audio/voice";
import type { JapaneseAudio, PlaybackRate } from "../supabase/functions/_shared/smart";
import { createAudioFocus } from "./audio/focus";
import { keepCachedAudio, prepareCachedAudio } from "./audio/cache";

export type PlayableAudio = JapaneseAudio | { source: "local"; uri: string };
export type PlaybackSource = PlayableAudio | { source: "sequence"; lines: readonly JapaneseAudio[] } |
  { source: "instruction"; preferred: JapaneseAudio; fallback: Extract<JapaneseAudio, { source: "device" }> };
export type PlayState = "idle" | "preparing" | "ready" | "playing" | "paused" | "completed" | "interrupted" | "error" | "unavailable";
export type PlaybackStatus = { state: PlayState; message?: string; position?: number; duration?: number; line?: number };
export type Playback = { stop: () => Promise<void>; togglePause?: () => void };

const focus = createAudioFocus();
export const takeCourseAudioFocus = focus.claim;

// Add licensed, reviewed Metro assets by opaque ID when they are available.
const bundledAssets: Readonly<Record<string, number>> = {};

export function playableAudio(audio?: PlayableAudio): audio is PlayableAudio {
  if (!audio) return false;
  if (audio.source === "device") return typeof audio.script === "string" && !!audio.script.trim();
  if (audio.source === "local") return typeof audio.uri === "string" && !!audio.uri;
  if (!audio.reviewed || !audio.license) return false;
  return audio.source === "bundled" ? !!bundledAssets[audio.asset] : /^https:\/\//i.test(audio.uri);
}

export function preloadCourseAudio(audio: PlaybackSource, download: boolean) {
  if (!download) return;
  const clips = audio.source === "sequence" ? audio.lines : audio.source === "instruction" ? [audio.preferred] : [audio];
  for (const clip of clips) {
    if ((clip.source === "recorded" || clip.source === "generated") && playableAudio(clip))
      void prepareCachedAudio(clip).catch(() => {});
  }
}

export function startCoursePlayback(source: PlaybackSource, rate: PlaybackRate, update: (status: PlaybackStatus) => void,
  completed?: () => void, download = true): Playback {
  let ended = false;
  let cleanup: Promise<void> | undefined;
  let nativeSetup: Promise<void> | undefined;
  let index = 0;
  let deadline: ReturnType<typeof setTimeout> | undefined;
  let interruption: ReturnType<typeof setTimeout> | undefined;
  let player: ReturnType<typeof createAudioPlayer> | undefined;
  let listener: { remove(): void } | undefined;
  let app: { remove(): void } | undefined;
  let speaking = false;
  let started = false;
  let heard = false;
  let paused = false;
  let unpin: (() => void) | undefined;
  const sequence = source.source === "sequence";
  let clips = sequence ? source.lines : source.source === "instruction" ? [source.preferred] : [source];
  let usingFallback = false;
  const emit = (state: PlayState, info?: Omit<PlaybackStatus, "state" | "line">) =>
    update({ state, line: sequence ? index : undefined, ...info });

  function releasePlayer() {
    clearTimeout(deadline);
    clearTimeout(interruption);
    interruption = undefined;
    listener?.remove();
    listener = undefined;
    if (player) {
      try { player.release(); } catch { /* Native playback may already have been released. */ }
      player = undefined;
    }
    unpin?.();
    unpin = undefined;
  }

  function finish(state: PlayState = "idle", message?: string) {
    if (ended) return cleanup ?? Promise.resolve();
    ended = true;
    app?.remove();
    releasePlayer();
    cleanup = Promise.allSettled([nativeSetup, speaking ? Speech.stop() : undefined]).then(() => release());
    emit(state, { message });
    if (state === "completed") completed?.();
    return cleanup;
  }

  const release = takeCourseAudioFocus(() => finish("interrupted"));
  function useFallback() {
    if (source.source !== "instruction" || usingFallback || ended) return false;
    usingFallback = true;
    releasePlayer();
    clips = [source.fallback];
    void startClip().catch(fail);
    return true;
  }
  function fail() {
    if (useFallback()) return;
    void finish("error", "Audio could not play. Try again when you’re ready.");
  }
  const interrupted = () => {
    void finish("interrupted", "Playback was interrupted. You can play it again.");
  };
  function finishClip() {
    if (ended) return;
    releasePlayer();
    if (index + 1 === clips.length) { void finish("completed"); return; }
    index++;
    void startClip().catch(fail);
  }

  async function startClip() {
    if (ended || !release.current()) return;
    const clip = clips[index];
    if (!playableAudio(clip)) {
      if (!useFallback()) void finish("unavailable", "Audio is unavailable for this activity.");
      return;
    }
    emit("preparing");
    deadline = setTimeout(fail, 15000);
    started = heard = paused = false;
    if (clip.source === "device") {
      const voice = await japaneseVoice().catch(() => undefined);
      if (ended) return;
      if (!voice) {
        void finish("unavailable", "Install or enable a Japanese voice in your device’s speech settings, then retry.");
        return;
      }
      emit("ready");
      speaking = true;
      Speech.speak(clip.script, {
        language: "ja-JP", voice: voice.identifier, rate, useApplicationAudioSession: true,
        onStart: () => { if (!ended) { clearTimeout(deadline); emit("playing"); } },
        onDone: () => { if (!ended) { speaking = false; finishClip(); } },
        onStopped: () => { if (!ended) { speaking = false; interrupted(); } },
        onError: fail,
      });
      return;
    }
    let asset: AudioSource;
    if (clip.source === "bundled") asset = bundledAssets[clip.asset];
    else if (clip.source === "local") asset = { uri: clip.uri };
    else {
      unpin = keepCachedAudio(clip);
      asset = { uri: await prepareCachedAudio(clip, download) };
    }
    if (ended) return;
    player = createAudioPlayer(asset, { updateInterval: 150 });
    const native = player;
    const startReady = () => {
      if (started || ended || player !== native) return;
      started = true;
      emit("ready");
      native.shouldCorrectPitch = true;
      native.setPlaybackRate(rate, "high");
      native.play();
    };
    listener = native.addListener("playbackStatusUpdate", status => {
      if (ended || player !== native) return;
      if (status.error) { fail(); return; }
      if (status.mediaServicesDidReset) { interrupted(); return; }
      if (status.didJustFinish) { finishClip(); return; }
      if (status.isLoaded) startReady();
      const timeline = status.duration > 0 && Number.isFinite(status.duration)
        ? { position: status.currentTime, duration: status.duration } : undefined;
      if (status.playing) {
        heard = true;
        clearTimeout(deadline);
        clearTimeout(interruption);
        interruption = undefined;
        emit("playing", timeline);
      } else if (paused) emit("paused", timeline);
      else if (heard && !status.isBuffering && !interruption) interruption = setTimeout(interrupted, 1200);
    });
    if (native.isLoaded) startReady();
  }

  emit("preparing");
  app = AppState.addEventListener("change", state => { if (state !== "active") interrupted(); });
  void (async () => {
    await release.ready;
    if (ended) return;
    await Speech.stop().catch(() => {});
    if (ended) return;
    nativeSetup = setAudioModeAsync({ allowsRecording: false, playsInSilentMode: true, interruptionMode: "doNotMix", shouldPlayInBackground: false });
    await nativeSetup;
    await startClip();
  })().catch(fail);

  const togglePause = () => {
    if (!player || !heard || ended) return;
    paused = !paused;
    clearTimeout(interruption);
    interruption = undefined;
    if (paused) player.pause();
    else player.play();
  };
  return { stop: () => finish(), get togglePause() {
    return !sequence && clips[index]?.source !== "device" ? togglePause : undefined;
  } };
}
