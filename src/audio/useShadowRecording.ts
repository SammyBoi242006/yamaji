import { useEffect, useRef, useState } from "react";
import { AppState, Platform } from "react-native";
import { AudioModule, RecordingPresets, getRecordingPermissionsAsync, requestRecordingPermissionsAsync, setAudioModeAsync } from "expo-audio";
import { Directory, File, Paths } from "expo-file-system";
import { takeCourseAudioFocus } from "../audioPlayback";
import { createBrowserRecorder, type ShadowRecorder } from "./browserRecorder";

type RecordingState = "ready" | "requesting" | "preparing" | "recording" | "stopping" | "recorded" | "error";
type Clip = { uri: string; seconds: number };
type Capture = {
  recorder: ShadowRecorder; release: () => void; setup?: Promise<void>; finishing?: Promise<void>;
  mode?: boolean; cancelled: boolean; duration: number; listener?: { remove(): void };
  poll?: ReturnType<typeof setInterval>; limit?: ReturnType<typeof setTimeout>;
};
const prefix = "yamaji-shadow-";
let swept = false;
function discard(uri?: string | null) {
  if (!uri) return;
  try {
    if (Platform.OS === "web") { if (uri.startsWith("blob:")) URL.revokeObjectURL(uri); return; }
    const file = new File(uri);
    if (file.exists) file.delete();
  } catch { /* The OS may have already removed this temporary recording. */ }
}

function discardOldClips() {
  if (swept || Platform.OS === "web") return;
  swept = true;
  for (const path of ["Audio", "ExpoAudio"]) {
    try {
      for (const item of new Directory(Paths.cache, path).list())
        if (item instanceof File && item.name.startsWith(prefix)) discard(item.uri);
    } catch { /* The recording directory may not exist yet. */ }
  }
}

export function useShadowRecording(enabled: boolean) {
  const [state, setState] = useState<RecordingState>("ready");
  const [seconds, setSeconds] = useState(0);
  const [clip, setClip] = useState<Clip>();
  const [message, setMessage] = useState("");
  const [settings, showSettings] = useState(false);
  const capture = useRef<Capture | undefined>(undefined);
  const saved = useRef<Clip | undefined>(undefined);
  const mounted = useRef(false);
  const epoch = useRef(0);
  const running = useRef(false);

  function save(next?: Clip) {
    discard(saved.current?.uri);
    saved.current = next;
    if (mounted.current) setClip(next);
  }

  function finish(entry: Capture, keep: boolean, problem?: string): Promise<void> {
    if (!keep) entry.cancelled = true;
    if (entry.finishing) return entry.finishing;
    clearInterval(entry.poll);
    clearTimeout(entry.limit);
    entry.listener?.remove();
    if (mounted.current) setState("stopping");
    entry.finishing = (async () => {
      let issue = problem;
      try {
        await entry.setup?.catch(() => {});
        entry.duration = Math.max(entry.duration, entry.recorder.currentTime || 0);
        if (entry.recorder.isRecording) await entry.recorder.stop();
        const uri = entry.recorder.uri;
        if (mounted.current && !entry.cancelled && uri && entry.duration > 0) save({ uri, seconds: entry.duration });
        else {
          discard(uri);
          if (keep && !entry.cancelled) issue = "No audio was recorded. Try again when you’re ready.";
        }
      } catch {
        discard(entry.recorder.uri);
        if (keep && !entry.cancelled) issue = "Your recording could not be saved. Try again.";
      } finally {
        try { entry.recorder.release(); } catch {}
        if (entry.mode) await setAudioModeAsync({ allowsRecording: false }).catch(() => {});
        entry.release();
        if (capture.current === entry) capture.current = undefined;
        running.current = false;
        if (mounted.current) {
          setMessage(issue ?? "");
          setState(issue ? "error" : saved.current ? "recorded" : "ready");
        }
      }
    })();
    return entry.finishing;
  }

  function clear() {
    epoch.current++;
    if (capture.current) void finish(capture.current, false);
    else {
      running.current = false;
      if (mounted.current) setState("ready");
    }
    save();
  }

  useEffect(() => {
    mounted.current = true;
    discardOldClips();
    const subscription = AppState.addEventListener("change", next => {
      if (next === "background" || next === "inactive" && capture.current) clear();
    });
    return () => { mounted.current = false; subscription.remove(); clear(); };
  }, []);
  useEffect(() => { if (!enabled) clear(); }, [enabled]);

  async function record() {
    if (!enabled) return;
    if (capture.current && state === "recording") { await finish(capture.current, true); return; }
    if (running.current) return;
    running.current = true;
    const request = ++epoch.current;
    const valid = () => mounted.current && epoch.current === request;
    setState("requesting");
    setMessage("");
    showSettings(false);
    let entry: Capture | undefined;
    try {
      let permission = await (Platform.OS === "web" ? requestRecordingPermissionsAsync() : getRecordingPermissionsAsync());
      if (!valid()) return;
      if (Platform.OS !== "web" && !permission.granted && permission.canAskAgain) permission = await requestRecordingPermissionsAsync();
      if (!valid()) return;
      if (!permission.granted) {
        running.current = false;
        showSettings(!permission.canAskAgain && Platform.OS !== "web");
        setMessage("Microphone access is off. You can listen to the model or skip speaking.");
        setState("error");
        return;
      }
      const { android, ios, ...preset } = RecordingPresets.HIGH_QUALITY;
      const platform = Platform.OS === "ios" ? ios : android;
      const recorder = Platform.OS === "web" ? createBrowserRecorder() :
        new AudioModule.AudioRecorder({ ...preset, ...platform, numberOfChannels: 1, fileName: prefix + Date.now() + "-" + request });
      const next: Capture = { recorder, release: () => {}, duration: 0, cancelled: false };
      entry = next;
      capture.current = next;
      const lease = takeCourseAudioFocus(() => { ++epoch.current; return finish(next, false, "Recording was interrupted."); });
      next.release = lease;
      setState("preparing");
      next.setup = (async () => {
        await lease.ready;
        if (!valid() || next.cancelled) return;
        next.mode = true;
        await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true, interruptionMode: "doNotMix", allowsBackgroundRecording: false });
        if (!valid() || next.cancelled) return;
        await recorder.prepareToRecordAsync();
        if (!valid() || next.cancelled) return;
        save();
        setSeconds(0);
        next.listener = recorder.addListener("recordingStatusUpdate", event => {
          if (event.hasError || event.mediaServicesDidReset) void finish(next, false, "Recording was interrupted. You can try again.");
          else if (event.isFinished) void finish(next, true);
        });
        recorder.record({ forDuration: 20 });
        let activeSample = false;
        next.poll = setInterval(() => {
          try {
            const status = recorder.getStatus();
            if (status.mediaServicesDidReset) { void finish(next, false, "Recording was interrupted. You can try again."); return; }
            next.duration = Math.max(next.duration, (status.durationMillis || 0) / 1000);
            if (status.isRecording) activeSample = true;
            else if (activeSample) {
              if (next.duration >= 19.5) void finish(next, true);
              else void finish(next, false, "Recording was interrupted. You can try again.");
              return;
            }
            if (valid()) setSeconds(Math.floor(next.duration));
          } catch { void finish(next, false, "Recording is no longer available."); }
        }, 200);
        // Safety cap for providers that do not implement forDuration. The visible timer uses recorder status.
        next.limit = setTimeout(() => { void finish(next, true); }, 20_000);
        setState("recording");
      })();
      await next.setup;
    } catch {
      if (entry) await finish(entry, false, "Recording is unavailable. You can skip this activity.");
      else if (valid()) { running.current = false; setMessage("Recording is unavailable on this device."); setState("error"); }
    }
  }

  return { state, seconds, clip, message, settings, record, discard: () => { save(); setState("ready"); } };
}
