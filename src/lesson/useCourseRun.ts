import { useEffect, useRef, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useQueryClient } from "@tanstack/react-query";
import type { CourseRun } from "../../supabase/functions/_shared/course";
import type { KanaInputMode, PlaybackRate, SmartAnswer } from "../../supabase/functions/_shared/smart";
import { allowsRomaji } from "../../supabase/functions/_shared/kanaInput";
import { apiRequest, ApiRequestError } from "../api";
import { progressKey, savedRunKey } from "../journey/courseQueries";

type Operation = "loading" | "answer" | "skip" | "hint" | "next";
type Pending = { run: string; action: "answer" | "skip"; body: Record<string, unknown> };
type State = "loading" | "instruction" | "input" | "submitting" | "advancing" | "feedback" | "complete" | "recovering" | "paused";

export function useCourseRun({ course, target, resume, timed, learner, token, preferredInput = "native" }: {
  course: string; target: string; resume?: string; timed?: boolean; learner: string; token: string; preferredInput?: KanaInputMode;
}) {
  const client = useQueryClient();
  const [run, setRun] = useState<CourseRun>();
  const currentRun = useRef<CourseRun | undefined>(undefined);
  const [answer, setAnswer] = useState<SmartAnswer>("");
  const [playbackRate, setPlaybackRate] = useState<PlaybackRate>();
  const [playbackCount, setPlaybackCount] = useState(0);
  const [inputMode, setInputMode] = useState<KanaInputMode>("native");
  const currentMode = useRef<KanaInputMode>("native");
  const [error, setError] = useState("");
  const [operation, setOperation] = useState<Operation>();
  const [offline, setOffline] = useState(false);
  const [queued, setQueued] = useState(false);
  const [clock, setClock] = useState(Date.now);
  const timerFinished = useRef<string | undefined>(undefined);
  const locked = useRef(false);
  const edit = useRef(0);
  const pending = 'yamaji.course.pending.v1:' + learner + ':' + course;
  const localRun = savedRunKey(learner, course);
  const draftKey = localRun + ':draft';
  const reader = useRef(token);
  reader.current = token;
  const current = run?.activity;
  const feedback = current?.feedback ?? run?.feedback;
  const seconds = run?.status === "active" && run.expiresAt ? Math.max(0, Math.ceil((Date.parse(run.expiresAt) - clock) / 1000)) : undefined;
  const state: State = run?.result ? "complete" : operation === "answer" || operation === "skip" ? "submitting" : operation === "next" ? "advancing"
    : operation === "loading" ? (run ? "recovering" : "loading") : offline || queued ? "paused" : error ? "recovering" : !run ? "loading"
    : feedback ? "feedback" : run.document ? "instruction" : "input";
  const rejected = (reason: unknown) => reason instanceof ApiRequestError && [400, 422].includes(reason.status);

  function request(path: string, body?: Record<string, unknown>, signal?: AbortSignal) {
    return apiRequest<CourseRun>('/courses/' + course + '/runs' + path, reader.current, {
      method: body ? "POST" : "GET", body: body ? JSON.stringify(body) : undefined, signal,
    });
  }

  function remember(value: CourseRun, persist = true) {
    const previous = currentRun.current;
    if (value.status === "complete" && !value.finishedAt && previous?.id === value.id) {
      const finishedAt = previous.finishedAt ?? (previous.status === "active" ? new Date().toISOString() : undefined);
      if (finishedAt) value = { ...value, finishedAt };
    }
    currentRun.current = value;
    if (previous?.id !== value.id || previous?.activity?.id !== value.activity?.id) {
      edit.current++;
      setAnswer("");
      setPlaybackRate(undefined);
      setPlaybackCount(0);
      const configured = value.kind === "lesson" && allowsRomaji(value.activity?.question.assistedKana, preferredInput) ? preferredInput : "native";
      currentMode.current = configured;
      setInputMode(configured);
    }
    if (value.expiresAt) setClock(Date.now());
    setRun(value);
    if (persist) void AsyncStorage.setItem(localRun, JSON.stringify(value)).catch(() => {});
  }

  function change(value: SmartAnswer, mode = currentMode.current) {
    const progress = currentRun.current;
    if (locked.current || queued || !progress?.activity || progress.feedback || progress.activity.feedback) return;
    edit.current++;
    setAnswer(value);
    void AsyncStorage.setItem(draftKey, JSON.stringify({ run: progress.id, assignment: progress.activity.id, answer: value, inputMode: mode })).catch(() => {});
  }

  function chooseInput(mode: KanaInputMode) {
    if (locked.current || queued || feedback || run?.kind !== "lesson" ||
        !(mode === "kana-keys" ? current?.question.kanaKeys?.length : allowsRomaji(current?.question.assistedKana, mode))) return;
    currentMode.current = mode;
    setInputMode(mode);
    const nextAnswer = mode === "kana-keys" && typeof answer === "string" && !Array.from(answer).every(glyph => current?.question.kanaKeys?.includes(glyph)) ? "" : answer;
    change(nextAnswer, mode);
  }

  async function restoreDraft(value: CourseRun) {
    if (!value.activity || value.feedback || value.activity.feedback || value.status !== "active") return;
    const version = edit.current;
    const text = await AsyncStorage.getItem(draftKey).catch(() => null);
    if (!text || edit.current !== version) return;
    try {
      const draft = JSON.parse(text);
      if (draft.run === value.id && draft.assignment === value.activity.id &&
        (typeof draft.answer === "string" || Array.isArray(draft.answer) && draft.answer.every((id: unknown) => typeof id === "string"))) {
        setAnswer(draft.answer);
        if (draft.inputMode === "native" || value.kind === "lesson" &&
          ((draft.inputMode === "romaji-hiragana" || draft.inputMode === "romaji-katakana") && allowsRomaji(value.activity.question.assistedKana, draft.inputMode) ||
            draft.inputMode === "kana-keys" && value.activity.question.kanaKeys?.length)) {
          currentMode.current = draft.inputMode;
          setInputMode(draft.inputMode);
        }
      }
    } catch { /* A malformed draft cannot affect authoritative progress. */ }
  }

  async function load(signal?: AbortSignal) {
    let value: CourseRun;
    const id = currentRun.current?.id ?? resume;
    const stored = await AsyncStorage.getItem(pending).catch(() => null);
    let entry: Pending | undefined;
    try { if (stored) entry = JSON.parse(stored) as Pending; } catch { /* Ignore an unreadable pending record. */ }
    try {
      value = id ? await request('/' + id, undefined, signal) : await request("", { target, timed }, signal);
    } catch (reason) {
      if (signal?.aborted || !(reason instanceof TypeError)) throw reason;
      const cached = await AsyncStorage.getItem(localRun).catch(() => null);
      const saved = cached ? JSON.parse(cached) as CourseRun : undefined;
      if (!saved || saved.target !== target || id && saved.id !== id) throw reason;
      if (signal?.aborted) return;
      remember(saved, false);
      setOffline(true);
      setQueued(entry?.run === saved.id);
      await restoreDraft(saved);
      return;
    }
    if (signal?.aborted) return;
    setOffline(false);
    remember(value);
    const pendingCurrent = !!entry && entry.run === value.id && value.status === "active" &&
      entry.body.assignment === value.activity?.id && !value.feedback && !value.activity?.feedback;
    setQueued(pendingCurrent);
    if (pendingCurrent && entry) {
      try {
        const updated = await request('/' + value.id + '/' + entry.action, entry.body, signal);
        if (signal?.aborted) return;
        remember(updated);
      } catch (reason) {
        if (!rejected(reason)) throw reason;
        await restoreDraft(value);
        setError(reason instanceof Error ? reason.message : "Edit your response and try again.");
      }
      setQueued(false);
    } else await restoreDraft(value);
    if (stored) await AsyncStorage.removeItem(pending).catch(() => {});
  }

  function sync(signal?: AbortSignal) {
    if (locked.current) return;
    locked.current = true;
    setOperation("loading");
    setError("");
    void load(signal).catch(reason => {
      if (signal?.aborted) return;
      if (reason instanceof TypeError) setOffline(true);
      setError(reason instanceof Error ? reason.message : "Your course could not sync. Try again.");
    }).finally(() => { if (!signal?.aborted) { locked.current = false; setOperation(undefined); } });
  }

  useEffect(() => {
    const controller = new AbortController();
    sync(controller.signal);
    return () => { controller.abort(); locked.current = false; };
  }, [course, target, resume, timed]);
  useEffect(() => { if (run?.id) void client.invalidateQueries({ queryKey: progressKey(learner, course) }); },
    [run?.id, run?.status, client, learner, course]);

  async function update(action: Exclude<Operation, "loading">) {
    if (!run || run.status !== "active" || locked.current || queued || offline || seconds === 0) return;
    if (feedback && action !== "next" || action === "hint" && !current?.hintAvailable ||
      action === "next" && current && !feedback) return;
    locked.current = true;
    setOperation(action);
    setError("");
    const attempt = action === "answer" || action === "skip";
    const body = action === "next" ? { block: run.document ? run.block : undefined, assignment: current?.id }
      : action === "hint" ? { assignment: current?.id, seen: current?.hints.length }
      : { assignment: current?.id, requestId: current?.id, answer: action === "answer" ? answer : null,
        playbackRate: action === "answer" ? playbackRate : undefined,
        playbackCount: action === "answer" && current?.question.audioExercise ? playbackCount : undefined,
        inputMode: action === "answer" && current?.question.input === "text" ? inputMode : undefined };
    let persisted = false;
    try {
      if (attempt) {
        await AsyncStorage.setItem(pending, JSON.stringify({ run: run.id, action, body }));
        persisted = true;
      }
      const next = await request('/' + run.id + '/' + action, body);
      remember(next);
      if (attempt) {
        await AsyncStorage.removeItem(pending).catch(() => {});
        await AsyncStorage.removeItem(draftKey).catch(() => {});
      }
    } catch (reason) {
      if (reason instanceof TypeError) setOffline(true);
      if (persisted && rejected(reason)) {
        await AsyncStorage.removeItem(pending).catch(() => {});
        persisted = false;
      }
      setQueued(persisted);
      setError(persisted ? "Your response is saved on this device. Sync to check whether it was received."
        : reason instanceof Error ? reason.message : "Unable to continue the lesson.");
    } finally { locked.current = false; setOperation(undefined); }
  }

  useEffect(() => {
    if (!run?.expiresAt || run.status !== "active") return;
    const interval = setInterval(() => setClock(Date.now()), 1000);
    return () => clearInterval(interval);
  }, [run?.expiresAt, run?.status]);
  useEffect(() => {
    if (seconds !== 0 || operation || !run || timerFinished.current === run.id) return;
    timerFinished.current = run.id;
    sync();
  }, [seconds, operation, run?.id]);

  function heard(rate: PlaybackRate) {
    setPlaybackRate(previous => previous ? Math.min(previous, rate) as PlaybackRate : rate);
    setPlaybackCount(previous => Math.min(1000, previous + 1));
  }

  return { run, current, answer, change, inputMode, chooseInput, playbackRate, playbackCount, heard, feedback, operation, state, error, offline, queued, seconds, update, sync };
}
