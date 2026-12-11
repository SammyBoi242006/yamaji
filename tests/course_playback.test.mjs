import assert from "node:assert/strict";
import { test } from "node:test";
import { registerHooks } from "node:module";

const signals = new Set();
const voices = [];
const utterances = [];
const players = [];
globalThis.yamajiTestAudio = {
  signals, voices, utterances, players,
  createPlayer() {
    let listener;
    const native = {
      isLoaded: true, released: false, sent: [],
      addListener(_, callback) { listener = callback; return { remove() {} }; },
      emit(event = {}) { listener?.({ duration: 2, currentTime: 0.5, isLoaded: true, ...event }); },
      play() { native.emit({ playing: true }); },
      pause() { native.emit({ playing: false }); },
      setPlaybackRate(rate) { native.sent.push(rate); },
      release() { native.released = true; },
    };
    players.push(native);
    return native;
  },
};
const asModule = source => "data:text/javascript," + encodeURIComponent(source);
const adapters = new Map(Object.entries({
  "expo-audio": "export const setAudioModeAsync=async()=>{};export const createAudioPlayer=()=>globalThis.yamajiTestAudio.createPlayer()",
  "react-native": "export const AppState={addEventListener(_, f){const s=globalThis.yamajiTestAudio.signals;s.add(f);return {remove(){s.delete(f)}}}}",
  "expo-speech": "export const VoiceQuality={Enhanced:'Enhanced'};export const getAvailableVoicesAsync=async()=>globalThis.yamajiTestAudio.voices;export const stop=async()=>{};export const speak=(text, options)=>globalThis.yamajiTestAudio.utterances.push({text,options})",
  "./audio/cache": "export const keepCachedAudio=()=>()=>{};export const prepareCachedAudio=async a=>a.uri",
}));
registerHooks({ resolve(specifier, context, next) {
  if (adapters.has(specifier)) return next(asModule(adapters.get(specifier)), context);
  if (specifier.startsWith("./audio/")) return next(specifier + ".ts", context);
  return next(specifier, context);
}});
const { startCoursePlayback } = await import("../src/audioPlayback.ts");
const tick = () => new Promise(resolve => setImmediate(resolve));

test("a device without Japanese voices reports availability without starting or crediting playback", async () => {
  voices.splice(0, voices.length, { language: "en-US", identifier: "english" });
  const events = [];
  let ended = 0;
  const run = startCoursePlayback({ source: "device", script: "あ" }, 1, state => events.push(state), () => ended++);
  await tick();
  assert.deepEqual(events.map(value => value.state), ["preparing", "preparing", "unavailable"]);
  assert.equal(utterances.length, 0);
  assert.equal(ended, 0);
  await run.stop();
});

test("a newly selected sound cancels an old provider and ignores its callbacks", async () => {
  voices.splice(0, voices.length, { language: "ja-JP", identifier: "japanese" });
  const first = [];
  const second = [];
  let completed = 0;
  const a = startCoursePlayback({ source: "device", script: "あ" }, 1, state => first.push(state.state), () => completed++);
  await tick();
  assert.equal(a.togglePause, undefined);
  const previous = utterances.at(-1).options;
  previous.onStart();
  startCoursePlayback({ source: "device", script: "い" }, 0.75, state => second.push(state.state), () => completed++);
  await tick();
  previous.onDone();
  assert.equal(first.at(-1), "interrupted");
  assert.equal(completed, 0);
  utterances.at(-1).options.onStart();
  utterances.at(-1).options.onDone();
  assert.equal(second.at(-1), "completed");
  assert.equal(completed, 1);
});

test("dialogue lines advance after provider completion and award one playback for the whole sequence", async () => {
  const events = [];
  let completed = 0;
  startCoursePlayback({ source: "sequence", lines: [{ source: "device", script: "一" }, { source: "device", script: "二" }] },
    1, state => events.push(state), () => completed++);
  await tick();
  utterances.at(-1).options.onStart();
  assert.equal(events.at(-1).line, 0);
  utterances.at(-1).options.onDone();
  await tick();
  assert.equal(completed, 0);
  assert.equal(utterances.at(-1).text, "二");
  utterances.at(-1).options.onStart();
  assert.equal(events.at(-1).line, 1);
  utterances.at(-1).options.onDone();
  assert.equal(completed, 1);
});

test("file playback uses native timeline, pauses, resumes and releases on background", async () => {
  const events = [];
  let completed = 0;
  const run = startCoursePlayback({ source: "local", uri: "file:///tmp/rec.m4a" }, 0.75, state => events.push(state), () => completed++);
  await tick();
  const device = players.at(-1);
  assert.equal(device.sent[0], 0.75);
  assert.equal(events.at(-1).state, "playing");
  assert.equal(events.at(-1).duration, 2);
  assert.equal(events.at(-1).position, 0.5);
  run.togglePause();
  assert.equal(events.at(-1).state, "paused");
  run.togglePause();
  assert.equal(events.at(-1).state, "playing");
  for (const change of signals) change("background");
  assert.equal(events.at(-1).state, "interrupted");
  assert.equal(device.released, true);
  device.emit({ didJustFinish: true });
  assert.equal(completed, 0);
  await run.stop();
});
