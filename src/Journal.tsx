import React, { useCallback, useEffect, useState } from "react";
import { Alert, Linking, Platform, Switch, View } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Pronunciation } from "./Pronunciation";
import type { Progress } from "./kana";
import { addReviewCard, rateReviewCard, type ReviewCards } from "./learningProgress";
import type { Grade } from "ts-fsrs";
import appConfig from "../app.json";
import ChevronDown from "lucide-react-native/icons/chevron-down";
import Award from "lucide-react-native/icons/award";
import BookOpen from "lucide-react-native/icons/book-open";
import Flag from "lucide-react-native/icons/flag";
import {
  Button,
  Chips,
  Item,
  Label,
  Link,
  Meter,
  Panel,
  T,
  Tap,
  between,
  row,
  useTheme,
} from "./ui";
import {
  entries,
  levels,
  practiceFilters,
  score,
  isCorrect,
  sessionTitle,
  lessonStreak,
  nextStreakCelebration,
  streakActivity,
  Level,
  Session,
  Question,
} from "./study";
type Appearance = "Light" | "Dark" | "System";
type StreakProgress = {
  celebratedDay?: string; resetAt?: number; resetRequest?: string;
  pending?: ReturnType<typeof lessonStreak>;
};
type Journal = {
  theme: Appearance;
  level: Level;
  readings: boolean;
  readAloud: boolean;
  courseAutoplay: boolean;
  courseKana: import("../supabase/functions/_shared/smart").KanaInputMode;
  courseAudioDownloads: boolean;
  courseSpeaking: boolean;
  speed: number;
  learned: string[];
  history: Session[];
  courseLessons: Record<string, Record<string, number>>;
  kana: Record<string, Progress>;
  streakProgress: Record<string, StreakProgress>;
  reviewCards: ReviewCards;
};
export function learnerActivity(data: Journal, learner: string) {
  const practice = data.history.filter(s => !s.learner || s.learner === learner);
  return streakActivity(practice, data.courseLessons[learner] ?? {}, data.streakProgress[learner]?.resetAt);
}

function credit(data: Journal, learner: string, id: string | undefined, time: number, now: number): Journal {
  if (!learner || !Number.isFinite(time)) return data;
  const lessons = data.courseLessons[learner] ?? {};
  if (id && lessons[id] !== undefined) return data;
  const progress = data.streakProgress[learner];
  if (time < (progress?.resetAt ?? 0)) return data;
  const activity = learnerActivity(data, learner);
  const result = lessonStreak(activity.practice, activity.lessons, id, time);
  const day = nextStreakCelebration(result, progress?.celebratedDay, new Date(now));
  const updated = id ? { ...data, courseLessons: { ...data.courseLessons, [learner]: { ...lessons, [id]: time } } } : data;
  if (!day || progress?.pending?.day === day) return updated;
  return { ...updated, streakProgress: { ...updated.streakProgress, [learner]: { ...progress, pending: result } } };
}

const empty: Journal = {
  theme: "Light",
  level: "N5",
  readings: true,
  readAloud: false,
  courseAutoplay: false,
  courseKana: "native",
  courseAudioDownloads: true,
  courseSpeaking: true,
  speed: 2,
  learned: [],
  history: [],
  courseLessons: {},
  kana: {},
  streakProgress: {},
  reviewCards: {},
};
const key = "yamaji.journal.v1";
export function useJournal() {
  const [data, set] = useState(empty),
    [ready, loaded] = useState(false),
    [error, problem] = useState("");
  const queue = React.useRef(Promise.resolve());
  useEffect(() => {
    let alive = true;
    AsyncStorage.getItem(key)
      .then((value) => {
        if (value && alive) set({ ...empty, ...JSON.parse(value) });
      })
      .catch(() => {
        if (alive) problem("The saved journal could not be opened.");
      })
      .finally(() => {
        if (alive) loaded(true);
      });
    return () => {
      alive = false;
    };
  }, []);
  useEffect(() => {
    if (!ready || error) return;
    queue.current = queue.current
      .then(() => AsyncStorage.setItem(key, JSON.stringify(data)))
      .catch(() =>
        problem(
          "Local storage is unavailable. Changes will last for this session.",
        ),
      );
  }, [ready, data, error]);
  function patch(value: Partial<Journal>) {
    set((previous) => ({ ...previous, ...value }));
  }
  function saveKana(learner: string, key: string, progress: Progress) {
    const now = Date.now();
    set(previous => {
      const updated = { ...previous, kana: { ...previous.kana, [key]: progress } };
      return previous.kana[key]?.session && !progress.session
        ? credit(updated, learner, "kana:" + key + ":" + now, now, now) : updated;
    });
  }
  function finish(s: Session, learner: string) {
    const now = Date.now();
    set(previous => {
      if (previous.history.some(v => v.id === s.id)) return previous;
      const reviewCards = s.answers.reduce((cards, answer) =>
        answer.choice && !isCorrect(answer) ? addReviewCard(cards, answer.question, s.time) : cards, previous.reviewCards);
      return { ...credit(previous, learner, undefined, s.time, now), history: [{ ...s, learner }, ...previous.history], reviewCards };
    });
  }
  const recordLesson = useCallback((learner: string, run: string, time: number) => {
    const now = Date.now();
    set(previous => credit(previous, learner, run, time, now));
  }, []);
  const markStreakCelebrated = useCallback((learner: string, day: string) => {
    set(previous => {
      const progress = previous.streakProgress[learner];
      if (progress?.pending?.day !== day) return previous;
      return { ...previous, streakProgress: { ...previous.streakProgress, [learner]: { ...progress, pending: undefined, celebratedDay: day } } };
    });
  }, []);
  const resetStreak = useCallback((learner: string, request: string) => {
    const resetAt = Date.now();
    set(previous => {
      if (previous.streakProgress[learner]?.resetRequest === request) return previous;
      return { ...previous, streakProgress: { ...previous.streakProgress, [learner]: { resetAt, resetRequest: request } } };
    });
  }, []);
  function addReview(question: Question) {
    const now = Date.now();
    set(previous => ({ ...previous, reviewCards: addReviewCard(previous.reviewCards, question, now) }));
  }
  function rateReview(id: string, rating: Grade, learner: string) {
    const now = Date.now();
    set(previous => {
      const card = previous.reviewCards[id];
      if (!card || card.schedule.due > now) return previous;
      const reviewCards = { ...previous.reviewCards, [id]: rateReviewCard(card, rating, now) };
      const updated = { ...previous, reviewCards };
      return Object.values(reviewCards).some(c => c.schedule.due <= now)
        ? updated : credit(updated, learner, "reviews:" + now, now, now);
    });
  }
  function toggle(id: string, learner: string) {
    const now = Date.now();
    set(previous => {
      if (previous.learned.includes(id)) {
        return { ...previous, learned: previous.learned.filter(value => value !== id) };
      }
      const updated = { ...previous, learned: [...previous.learned, id] };
      return credit(updated, learner, "card:" + id + ":" + new Date(now).toDateString(), now, now);
    });
  }
  return {
    data,
    ready,
    error,
    patch,
    saveKana,
    finish,
    recordLesson,
    markStreakCelebrated,
    resetStreak,
    addReview,
    rateReview,
    toggle,
    reset: () => set({ ...empty }),
  };
}
export type Store = ReturnType<typeof useJournal>;
export function Statistics({
  data,
  open,
}: {
  data: Journal;
  open: (s: Session) => void;
}) {
  const [filter, setFilter] = useState<(typeof practiceFilters)[number] | "All">("All"),
    [expanded, expand] = useState(true);
  const c = useTheme();
  const list = data.history.filter(
      (s) => filter === "All" || s.mode === filter || s.subjects?.some(subject => subject === filter),
    ),
    correct = list.reduce((n, s) => n + score(s), 0),
    total = list.reduce((n, s) => n + s.answers.length, 0),
    unanswered = list.reduce((n, s) => n + s.answers.filter(answer => !answer.choice).length, 0);
  return (
    <View style={{ gap: 16 }}>
      <Chips items={["All", ...practiceFilters]} value={filter} choose={setFilter} />
      <Panel>
        <Label>ACCURACY</Label>
        <T display size={52}>
          {total ? Math.round((100 * correct) / total) + "%" : "—"}
        </T>
        <Meter value={total ? (100 * correct) / total : 0} />
        <T>
          {correct} correct · {total - correct - unanswered} incorrect{unanswered ? ` · ${unanswered} unanswered` : ""} · {list.length}{" "}
          sessions
        </T>
        <T color={c.muted}>
          {list.reduce((n, s) => n + s.seconds, 0)} seconds of practice
        </T>
      </Panel>
      <Panel>
        <View style={between}>
          <T display size={25}>
            Practice history
          </T>
          <Link
            title={expanded ? "Collapse" : "Expand"}
            onPress={() => expand(!expanded)}
          />
        </View>
        {expanded &&
          (list.length ? (
            list.map((s, i) => {
              const month = new Date(s.time).toLocaleDateString(undefined, {
                month: "long",
                year: "numeric",
              });
              return (
                <View key={s.id}>
                  {(!i ||
                    month !==
                      new Date(list[i - 1].time).toLocaleDateString(undefined, {
                        month: "long",
                        year: "numeric",
                      })) && <Label>{month.toUpperCase()}</Label>}
                  <Item
                    title={(s.levels || [s.level]).join(" + ") + " · " + sessionTitle(s)}
                    info={
                      new Date(s.time).toLocaleDateString() +
                      "   ·   " +
                      score(s) +
                      " / " +
                      s.answers.length +
                      " correct"
                    }
                    onPress={() => open(s)}
                  />
                </View>
              );
            })
          ) : (
            <T color={c.muted}>
              Complete a practice session to see your results here.
            </T>
          ))}
      </Panel>
    </View>
  );
}
export function Profile({
  data, name, streakDays,
  achievements,
  settings,
}: {
  data: Journal;
  name: string;
  streakDays: number;
  achievements: () => void;
  settings: () => void;
}) {
  const xp = data.history.reduce((n, s) => n + 10 * score(s), 0);
  return (
    <View style={{ gap: 16 }}>
      <Panel>
        {!!name && <T display size={28}>{name}</T>}
        <Label>STUDY RANK · LEVEL {1 + Math.floor(xp / 100)}</Label>
        <T display size={34}>
          {xp >= 300 ? "Trail guide" : xp >= 100 ? "Explorer" : "Trailhead"}
        </T>
        <Meter value={xp % 100} />
        <T>
          {xp} XP earned · {100 - (xp % 100)} XP to the next level
        </T>
        <T>
          {data.history.length} sessions · {streakDays} day streak
        </T>
      </Panel>
      <Panel>
        <Item
          title="Achievements"
          info="Your study milestones"
          onPress={achievements}
        />
        <Item
          title="Settings"
          info="Appearance and learning preferences"
          onPress={settings}
        />
      </Panel>
    </View>
  );
}
export function Achievements({ data }: { data: Journal }) {
  const c = useTheme();
  return (
    <Panel>
      {[
        {
          title: "First steps",
          detail: "Complete your first practice session.",
          done: data.history.length > 0,
          Icon: Flag,
        },
        {
          title: "Field notebook",
          detail: "Mark five study entries as learned.",
          done: data.learned.length >= 5,
          Icon: BookOpen,
        },
        {
          title: "Perfect round",
          detail: "Answer every question in a session correctly.",
          done: data.history.some((s) => score(s) === s.answers.length),
          Icon: Award,
        },
      ].map(({ title, detail, done, Icon }) => (
        <View key={title} style={{ ...row, paddingVertical: 8 }}>
          <Icon color={done ? c.accent : c.muted} />
          <View style={{ flex: 1, gap: 4 }}>
            <T bold>{title}</T>
            <T size={13}>{detail}</T>
          </View>
          <T size={12}>{done ? "Earned" : "Locked"}</T>
        </View>
      ))}
    </Panel>
  );
}
export function Settings({
  store,
  profile,
  signOut,
  deleteAccount,
  accountError,
}: {
  store: Store;
  profile: () => void;
  signOut: () => void;
  deleteAccount: () => void;
  accountError: string;
}) {
  const { data, patch } = store;
  const [appearance, setAppearance] = useState(false);
  const [pronunciation, setPronunciation] = useState(false);
  const [credits, setCredits] = useState(false);
  const deletionUrl = process.env.EXPO_PUBLIC_ACCOUNT_DELETION_URL;
  const c = useTheme();
  function confirm(title: string, message: string, action: string, run: () => void) {
    Alert.alert(title, message, [{ text: "Cancel", style: "cancel" }, { text: action, style: "destructive", onPress: run }], { cancelable: true });
  }
  function openUrl(url: string) {
    void Linking.openURL(url).catch(() => Alert.alert("Couldn’t open the link", url));
  }
  return <View style={{ gap: 16 }}>
    <Panel>
      <Label>PREFERENCES</Label>
      <Tap label={`Appearance, ${data.theme}, ${appearance ? "collapse" : "expand"}`} onPress={() => setAppearance(!appearance)} style={{ ...between, minHeight: 48 }}>
        <T bold>Appearance</T><View style={row}><T color={c.muted}>{data.theme}</T><ChevronDown size={18} color={c.muted} style={{ transform: [{ rotate: appearance ? "180deg" : "0deg" }] }} /></View>
      </Tap>
      {appearance && <View style={{ paddingHorizontal: 12, borderRadius: 10, backgroundColor: c.rail }}>{(["System", "Light", "Dark"] as const).map(theme => <Tap key={theme} selected={theme === data.theme} onPress={() => { patch({ theme }); setAppearance(false); }} style={{ ...between, minHeight: 46 }}><T>{theme}</T>{theme === data.theme && <T bold color={c.accent}>✓</T>}</Tap>)}</View>}
      <Item title="Pronunciation" info="Japanese voice and speech speed" onPress={() => setPronunciation(true)} />
    </Panel>
    <Panel>
      <Label>LEARNING</Label>
      <T bold>Daily practice level</T>
      <Chips items={levels} value={data.level} choose={level => patch({ level })} />
      <View style={between}><T style={{ flex: 1 }}>Show kana readings on study cards</T><Switch accessibilityLabel="Show kana readings" value={data.readings} onValueChange={readings => patch({ readings })} /></View>
      <Item title="Study profile" info="Rank and achievements" onPress={profile} />
      <Item title="Clear local journal" info="Remove saved activity and preferences" onPress={() => confirm("Clear local journal?", "This erases activity and preferences stored on this device.", "Erase journal", store.reset)} />
    </Panel>
    <Panel>
      <Label>PRIVACY</Label>
      {["Privacy policy", "Terms of use"].map(title => <View key={title} accessibilityState={{ disabled: true }} style={{ minHeight: 44, justifyContent: "center", borderBottomWidth: 1, borderColor: c.line }}><T color={c.muted}>{title}</T></View>)}
    </Panel>
    <Panel>
      <Label>ABOUT</Label>
      <Item title="Acknowledgements" onPress={() => setCredits(!credits)} />
      {credits && <View style={{ gap: 6 }}><T size={14}>Yamaji uses OpenJLPT data, including JMdict and KANJIDIC2 from EDRDG, Jonathan Waller’s JLPT lists, and sentences from Tatoeba.</T><Link title="OpenJLPT and source credits" onPress={() => openUrl("https://github.com/evanclan/OpenJLPT")} /><Link title="CC BY-SA 4.0 licence" onPress={() => openUrl("https://creativecommons.org/licenses/by-sa/4.0/")} /></View>}
      <View style={between}><T bold>Version</T><T>{appConfig.expo.version}{Platform.OS === "android" && ` · Build ${appConfig.expo.android.versionCode}`}</T></View>
    </Panel>
    <Panel>
      <Label>ACCOUNT</Label>
      {deletionUrl?.startsWith("https://") && <Item title="Account deletion help" onPress={() => openUrl(deletionUrl)} />}
      <Item title="Sign out" onPress={() => confirm("Sign out of Yamaji?", "You can sign back in with Google on this device.", "Sign out", signOut)} />
      <Tap onPress={() => confirm("Delete your account?", "Your Yamaji account, profile and local journal will be permanently deleted. This cannot be undone.", "Delete account", deleteAccount)} style={{ minHeight: 44, justifyContent: "center" }}><T bold color={c.accent}>Delete account</T></Tap>
      {!!accountError && <T color={c.accent}>{accountError}</T>}
    </Panel>
    {pronunciation && <Pronunciation store={store} close={() => setPronunciation(false)} />}
  </View>;
}
