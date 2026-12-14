import React, { useEffect, useRef, useState } from "react";
import {
  BackHandler,
  Image,
  ScrollView,
  View,
  useColorScheme,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { useFonts } from "expo-font";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import LayoutDashboard from "lucide-react-native/icons/layout-dashboard";
import LibraryBig from "lucide-react-native/icons/library-big";
import BookOpen from "lucide-react-native/icons/book-open";
import Compass from "lucide-react-native/icons/compass";
import ChartNoAxesColumnIncreasing from "lucide-react-native/icons/chart-no-axes-column-increasing";
import Settings2 from "lucide-react-native/icons/settings-2";
import ArrowLeft from "lucide-react-native/icons/arrow-left";
import Flame from "lucide-react-native/icons/flame";
import UserRound from "lucide-react-native/icons/user-round";
import {
  Theme,
  light,
  dark,
  T,
  Tap,
  Label,
  Button,
  between,
  row,
} from "./src/ui";
import { KanjiReel, SeasonalMatch } from "./src/FieldExercises";
import { Home } from "./src/Home";
import { KanaLibrary } from "./src/KanaLibrary";
import { KanjiLevel } from "./src/KanjiLevel";
import { DailyCelebration } from "./src/StudyStreakCard";
import { status as characterStatus, type Script } from "./src/kana";
import { KanjiPreview } from "./src/KanjiPractice";
import { CourseActivity } from "./src/Learn";
import { LearnJourneyScreen } from "./src/journey/LearnJourneyScreen";
import { SmartLearning } from "./src/SmartLearning";
import { AssessmentSetup, FocusSetup, LearningActions, StudyQueue } from "./src/LearningScreens";
import { weakItems } from "./src/learningProgress";
import { mockQuestionCount, mockSubjects, type LearningRequest } from "./supabase/functions/_shared/learning";
import { Collection, Library, LibraryDeck, libraryDark, libraryLight } from "./src/Library";
import type { Deck, Shelf } from "./src/libraryData";
import type { StudyEntry } from "./src/kanjiLearning";
import {
  EntryDetail,
  Practice,
  PracticeSkillScreen,
  Quiz,
  Result,
} from "./src/StudyScreens";
import {
  Achievements,
  Profile,
  Settings,
  Statistics,
  useJournal,
  learnerActivity,
} from "./src/Journal";
import { Entry, Level, PracticeSkill, PracticeSubject, Session, Subject, streak } from "./src/study";
import * as Linking from "expo-linking";
import { SignedOutScreen } from "./src/auth/SignedOutScreen";
import { LoadingScreen } from "./src/LoadingScene";
import { jakartaFonts, TypographyReady } from "./src/theme/typography";
import { OnboardingScreen } from "./src/auth/AuthScreens";
import { apiRequest, completeAuthLink, endSession, loadProfile, saveProfile, type OnboardingProfile } from "./src/api";
import { supabase } from "./src/auth/supabase";
import type { Session as AuthSession } from "@supabase/supabase-js";

const tabs = ["Home", "Learn", "Library", "Practice", "Stats", "Settings"] as const;
const learnEnabled = process.env.EXPO_PUBLIC_LEARN_ENABLED !== "false";
type Tab = (typeof tabs)[number];
type Page =
  | { name: Script }
  | { name: Tab | "Profile" | "Achievements" | "Reel" | "Seasonal" | "Queue" | "Focus" | "Mock" }
  | { name: "Smart"; levelOverride?: Level }
  | { name: "Card"; entry: Entry }
  | { name: "Collection"; shelf: Shelf }
  | { name: "Deck"; deck: Deck }
  | { name: "CourseRun"; course: string; target: string; resume?: string; timed?: boolean }
  | { name: PracticeSkill }
  | {
      name: "Quiz";
      plan: LearningRequest;
      timeLimit: number;
      examMinutes?: number;
    }
  | { name: "Review"; session: Session };
type Route = Page & { subject?: Subject; filter?: Level };
const icons = [
  LayoutDashboard,
  BookOpen,
  LibraryBig,
  Compass,
  ChartNoAxesColumnIncreasing,
  Settings2,
];
const titles = {
  Hiragana: "Hiragana",
  Katakana: "Katakana",
  Reel: "Kanji slideshow",
  Seasonal: "Seasonal pairs",
  Home: "Study room",
  Learn: "Learn",
  CourseRun: "Course activity",
  Library: "Study library",
  Practice: "Practice studio",
  Reading: "Reading practice",
  Listening: "Listening practice",
  Queue: "Spaced review",
  Focus: "Focused practice",
  Mock: "Mock test",
  Smart: "Smart Learning",
  Stats: "Study statistics",
  Settings: "Settings",
  Profile: "Study profile",
  Achievements: "Achievements",
  Card: "Study card",
  Collection: "Collection",
  Deck: "Study card",
  Quiz: "Practice session",
  Review: "Session review",
};
const jp = {
  Hiragana: "ひらがな",
  Katakana: "カタカナ",
  Reel: "漢字",
  Seasonal: "四季",
  Home: "学習室",
  Learn: "学ぶ",
  CourseRun: "学習",
  Library: "図書室",
  Practice: "練習",
  Reading: "読解",
  Listening: "聴解",
  Queue: "復習",
  Focus: "重点練習",
  Mock: "模擬試験",
  Smart: "学習",
  Stats: "記録",
  Settings: "設定",
  Profile: "学習者",
  Achievements: "達成",
  Card: "学習",
  Collection: "図書室",
  Deck: "学習",
  Quiz: "練習",
  Review: "復習",
};
export default function App() {
  const [fontsReady, fontError] = useFonts(jakartaFonts);
  return (
    <QueryClientProvider client={queryClient}>
      <SafeAreaProvider>
        <TypographyReady.Provider value={fontsReady}>
          <Workspace fontsPending={!fontsReady && !fontError} />
        </TypographyReady.Provider>
      </SafeAreaProvider>
    </QueryClientProvider>
  );
}
const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 30 * 60_000, gcTime: 60 * 60_000, retry: 1, refetchOnWindowFocus: false },
  },
});
const streakTestReset = __DEV__ ? process.env.EXPO_PUBLIC_STREAK_TEST_RESET : undefined;
const [streakResetEmail, streakResetRequest] = streakTestReset?.split("|") ?? [];

function Workspace({ fontsPending }: { fontsPending: boolean }) {
  const store = useJournal(),
    { data, ready, resetStreak } = store;
  const [session, setSession] = useState<AuthSession | null>(null);
  const learner = session?.user.id;
  const email = session?.user.email;
  const streakProgress = data.streakProgress[learner ?? ""];
  const activity = learnerActivity(data, learner ?? "");
  const celebration = learner && <DailyCelebration key={learner} learner={learner}
    pending={streakProgress?.pending} mark={store.markStreakCelebrated} />;
  const studyHistory = [...activity.practice, ...Object.values(activity.lessons).map(time => ({ time }))];
  const streakDays = streak(studyHistory);
  const [authReady, setAuthReady] = useState(false);
  const [profile, setProfile] = useState<OnboardingProfile | null>(null);
  const [loadedUser, setLoadedUser] = useState<string | null>(null);
  const [savingProfile, setSavingProfile] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [profileError, setProfileError] = useState("");
  const [authError, setAuthError] = useState("");

  const system = useColorScheme();
  const isDark = data.theme === "Dark" || (data.theme === "System" && system === "dark");
  const [stack, setStack] = useState<Route[]>([{ name: "Home" }]);
  const [preview, previewKanji] = useState<StudyEntry>();
  const [quizExit, setQuizExit] = useState<{ leave: () => void } | null>(null);
  const quizScroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const page = stack[stack.length - 1];
  const tab = stack[0].name;
  const inLibrary = page.name === "Library" || page.name === "Collection" || page.name === "Deck";
  const c = inLibrary ? (isDark ? libraryDark : libraryLight) : (isDark ? dark : light);
  useEffect(() => {
    let active = true;
    supabase.auth.getSession().then(({ data: result }) => {
      if (active) {
        setSession(result.session);
        setAuthReady(true);
      }
    }).catch(() => active && setAuthReady(true));
    const handleLink = (url: string | null) => {
      if (url) void completeAuthLink(url).catch(reason => {
        if (active) setAuthError(reason instanceof Error ? reason.message : "Could not open the sign-in link.");
      });
    };
    const links = Linking.addEventListener("url", ({ url }) => handleLink(url));
    void Linking.getInitialURL().then(url => { if (active) handleLink(url); }).catch(() => {});
    const { data: listener } = supabase.auth.onAuthStateChange((_event, next) => {
      setSession(next);
      if (!next) {
        setProfile(null);
        setLoadedUser(null);
        setSaveError("");
        setQuizExit(null);
        setStack([{ name: "Home" }]);
      }
      setAuthReady(true);
    });
    return () => {
      active = false;
      listener.subscription.unsubscribe();
      links.remove();
    };
  }, []);
  useEffect(() => {
    if (!session?.access_token) {
      setProfile(null);
      setLoadedUser(null);
      return;
    }
    let active = true;
    setLoadedUser(null);
    setProfileError("");
    loadProfile(session.access_token)
      .then((value) => active && setProfile(value))
      .catch((error: unknown) => active && setProfileError(error instanceof Error ? error.message : "Your profile could not be loaded."))
      .finally(() => active && setLoadedUser(session.user.id));
    return () => { active = false; };
  }, [session?.user.id]);
  useEffect(() => {
    if (profile?.target_level) store.patch({ level: profile.target_level });
  }, [profile?.target_level]);
  useEffect(() => {
    if (ready && learner && streakResetRequest && email?.toLowerCase() === streakResetEmail?.toLowerCase()) {
      resetStreak(learner, streakResetRequest);
    }
  }, [ready, learner, email, resetStreak]);
  function navigate(leave: () => void) {
    if (page.name !== "Quiz") {
      leave();
      return;
    }
    setQuizExit(current => current ?? { leave: () => { setQuizExit(null); leave(); } });
  }
  const go = (route: Route) => navigate(() => setStack([route]));
  const push = (route: Route) => setStack((v) => [...v, route]);
  const back = () => navigate(() => {
    setStack(v => v.length > 1 ? v.slice(0, -1) : [{ name: "Home" }]);
  });
  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      if (page.name === "CourseRun") return false;
      if (stack.length === 1 && tab === "Home") return false;
      back();
      return true;
    });
    return () => sub.remove();
  }, [stack.length, tab, page.name]);
  function start(
    subjects: PracticeSubject[],
    selectedLevels: Level[],
    count = 10,
    timeLimit = 20,
  ) {
    openQuiz({ mode: "practice", subjects, levels: selectedLevels, count }, timeLimit);
  }
  function openQuiz(plan: LearningRequest, timeLimit = 0, examMinutes?: number) {
    push({ name: "Quiz", plan, timeLimit, examMinutes });
  }
  function body(r: Route) {
    switch (r.name) {
      case "Reel":
        return <KanjiReel />;
      case "Seasonal":
        return <SeasonalMatch complete={() => store.recordLesson(learner!, "pairs:" + Date.now(), Date.now())} />;
      case "Home":
        return (
          <Home
            kana={name => push({ name })}
            radicals={() => setStack([{ name: "Library" }, { name: "Collection", shelf: { kind: "Radicals", scope: "All" } }])}
            learned={data.learned}
            level={data.level}
            history={studyHistory}
            study={() => push({ name: "Smart" })}
            entry={(entry) => push({ name: "Card", entry })}
            library={(subject, filter) => setStack(filter ? [
              { name: "Library", subject }, { name: "Collection", shelf: { kind: subject || "Kanji", scope: filter } },
            ] : [{ name: "Library", subject }])}
          />
        );
      case "Hiragana":
      case "Katakana": {
        const key = learner + ":" + r.name;
        return <KanaLibrary key={key} script={r.name} speed={data.speed} progress={data.kana[key]}
          celebration={celebration} save={progress => store.saveKana(learner!, key, progress)} />;
      }
      case "Library":
        return (
          <Library
            initial={r.subject || "Kanji"}
            browse={shelf => push({ name: "Collection", shelf })}
          />
        );
      case "Learn":
        return <LearnJourneyScreen level={data.level} token={session?.access_token ?? ""} learner={session?.user.id ?? ""}
          streak={streakDays} brand={brand(true)} profile={profileButton} visible={page.name === "Learn"}
          open={(course, target, resume, timed) => push({ name: "CourseRun", course, target, resume, timed })} review={levelOverride => push({ name: "Smart", levelOverride })} />;
      case "CourseRun":
        return <CourseActivity course={r.course} target={r.target} resume={r.resume} timed={r.timed} token={session?.access_token ?? ""} learner={session?.user.id ?? ""}
          readings={data.readings} speed={data.speed} autoplay={data.courseAutoplay} preferredInput={data.courseKana}
          download={data.courseAudioDownloads} speaking={data.courseSpeaking} done={back}
          recordLesson={store.recordLesson} />;
      case "Collection": {
        const level = r.shelf.kind === "Radicals" ? "Radicals" : r.shelf.kind === "Kanji" ? r.shelf.scope : "All";
        if (level !== "All") {
          const key = learner + (level === "Radicals" ? ":Radicals" : ":Kanji:" + level);
          return <KanjiLevel key={key} level={level} back={back} open={previewKanji}
            speed={data.speed} progress={data.kana[key]} celebration={page === r && celebration}
            save={progress => store.saveKana(learner!, key, progress)} />;
        }
        return <Collection {...r.shelf} back={back} learned={data.learned} open={deck =>
          deck.kind === "Kanji" ? previewKanji(deck.items[deck.initial]) : push({ name: "Deck", deck })} />;
      }
      case "Deck":
        return <LibraryDeck deck={r.deck} learned={data.learned} toggle={id => store.toggle(id, learner!)} speed={data.speed} readings={data.readings} />;
      case "Practice":
        return <View style={{ gap: 16 }}>
          <Button title="Smart Learning" onPress={() => push({ name: "Smart" })} />
          <Practice level={data.level} start={start} openSkill={name => push({ name })}
            learningActions={<LearningActions cards={data.reviewCards} review={() => push({ name: "Queue" })}
              focus={() => push({ name: "Focus" })} mock={() => push({ name: "Mock" })} />} />
        </View>;
      case "Smart":
        return <SmartLearning token={session?.access_token ?? ""} levelOverride={r.levelOverride}
          complete={id => store.recordLesson(learner!, "smart:" + id, Date.now())} />;
      case "Reading":
        return <AssessmentSetup kind="reading" level={data.level} start={level =>
          openQuiz({ mode: "practice", subjects: ["Reading"], levels: [level], count: 4 })} />;
      case "Listening":
        return <PracticeSkillScreen skill={r.name} />;
      case "Queue":
        return <StudyQueue cards={data.reviewCards} rate={(id, rating) => store.rateReview(id, rating, learner!)} />;
      case "Focus": {
        const items = weakItems(data.history).slice(0, 10);
        return <FocusSetup items={items} start={() => openQuiz({
          mode: "focus",
          subjects: [...new Set(items.map(item => item.subject))],
          levels: [...new Set(items.map(item => item.level))],
          count: 10,
          focus: items.map(({ itemKey, type }) => ({ itemKey, type })),
        })} />;
      }
      case "Mock":
        return <AssessmentSetup kind="mock" level={data.level} start={(level, minutes) =>
          openQuiz({ mode: "mock", subjects: mockSubjects, levels: [level], count: mockQuestionCount }, 0, minutes)} />;
      case "Quiz":
        return (
          <Quiz
            readAloud={data.readAloud}
            speed={data.speed}
            plan={r.plan}
            timeLimit={r.timeLimit}
            examMinutes={r.examMinutes}
            token={session?.access_token || ""}
            exit={quizExit}
            stay={() => setQuizExit(null)}
            next={() => quizScroll.current?.scrollTo({ y: 0, animated: false })}
            complete={(session) => {
              store.finish(session, learner!);
              setQuizExit(null);
              setStack((v) => [...v.slice(0, -1), { name: "Review", session }]);
            }}
          />
        );
      case "Review":
        return (
          <View style={{ gap: 16 }}>
            <Result session={r.session} cards={data.reviewCards} addReview={store.addReview} />
            <Button
              title={tab === "Stats" ? "Back to history" : tab === "Practice" ? "Back to practice" : "Back to study room"}
              onPress={back}
            />
          </View>
        );
      case "Card":
        return (
          <EntryDetail
            speed={data.speed}
            entry={r.entry}
            learned={data.learned.includes(r.entry.id)}
            readings={data.readings}
            toggle={() => store.toggle(r.entry.id, learner!)}
          />
        );
      case "Stats":
        return (
          <Statistics
            data={data}
            open={(session) => push({ name: "Review", session })}
          />
        );
      case "Profile":
        return (
          <Profile
            name={profile?.display_name || ""}
            data={data}
            streakDays={streakDays}
            achievements={() => push({ name: "Achievements" })}
            settings={() => go({ name: "Settings" })}
          />
        );
      case "Achievements":
        return <Achievements data={data} />;
      case "Settings":
        return (
          <Settings
            store={store}
            profile={() => push({ name: "Profile" })}
            signOut={() => { void endSession().catch(() => setProfileError("Sign-out failed. Please try again.")); }}
            deleteAccount={() => { void deleteAccount(); }}
            accountError={profileError}
          />
        );
    }
  }
  function brand(compact = false) {
    return (
      <View style={{ ...row, gap: 10 }}>
        <Image
          source={require("./assets/icon.png")}
          style={{ height: compact ? 34 : 38, width: compact ? 34 : 38, borderRadius: 9 }}
        />
        <View>
          <T bold={compact} display={!compact} size={compact ? 24 : 27}>
            Yamaji
          </T>
        </View>
      </View>
    );
  }
  function nav() {
    return tabs.map((t, i) => {
      if (t === "Learn" && !learnEnabled) return null;
      const Icon = icons[i],
        on = tab === t;
      return (
        <Tap
          key={t}
          selected={on}
          onPress={() => go({ name: t })}
          style={{
            flex: 1,
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            paddingHorizontal: 0,
            minHeight: 57,
            borderRadius: 9,
            backgroundColor: on ? c.wash : "transparent",
            gap: 4,
          }}
        >
          <Icon size={20} color={on ? c.accent : c.muted} />
          <T size={10} bold={on} color={on ? c.accent : c.muted}>
            {t}
          </T>
        </Tap>
      );
    });
  }
  const profileButton = (
    <Tap
      label="Open study profile"
      onPress={() => {
        if (page.name !== "Profile") navigate(() => push({ name: "Profile" }));
      }}
      style={{
        width: 42,
        height: 42,
        alignItems: "center",
        justifyContent: "center",
        borderRadius: 21,
        borderWidth: 1,
        borderColor: c.line,
        backgroundColor: c.rail,
      }}
    >
      <UserRound color={c.ink} size={20} />
    </Tap>
  );
  async function finishOnboarding(value: Pick<OnboardingProfile, "display_name" | "target_level" | "daily_goal_minutes" | "preferred_subjects" | "onboarding_completed">) {
    if (!session) return;
    setSaveError("");
    setSavingProfile(true);
    try {
      setProfile(await saveProfile(session.access_token, value));
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : "Your profile could not be saved.");
    } finally {
      setSavingProfile(false);
    }
  }
  async function deleteAccount() {
    if (!session) return;
    setProfileError("");
    try {
      await apiRequest("/profile", session.access_token, { method: "DELETE" });
      store.reset();
      await endSession();
    } catch (error) {
      setProfileError(error instanceof Error ? error.message : "Account deletion could not be completed.");
    }
  }
  const authFrame = (children: React.ReactNode) => (
    <Theme.Provider value={c}>
      <SafeAreaView style={{ flex: 1, backgroundColor: c.bg }}>
        <StatusBar style={isDark ? "light" : "dark"} />
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ alignItems: "center", paddingHorizontal: 22, paddingVertical: 22 }}>
          <View style={{ width: "100%", maxWidth: 560, gap: 18 }}>{children}</View>
        </ScrollView>
      </SafeAreaView>
    </Theme.Provider>
  );
  if (!authReady || fontsPending) return <LoadingScreen key="account" label="Restoring your account…" />;
  if (!session) return <SignedOutScreen linkError={authError} clearLinkError={() => setAuthError("")} />;
  if (loadedUser !== session.user.id) return <LoadingScreen key={session.user.id} label="Loading your study profile…" />;
  if (profileError && !profile) return authFrame(
    <View style={{ gap: 12 }}>
      <T display size={30}>We could not load your profile</T>
      <T color={c.accent}>{profileError}</T>
      <Button title="Sign out" onPress={() => { void supabase.auth.signOut(); }} />
    </View>,
  );
  if (!profile?.onboarding_completed) return authFrame(
    <OnboardingScreen
      initialName={profile?.display_name || String(session.user.user_metadata?.full_name || session.user.user_metadata?.name || "")}
      saving={savingProfile}
      error={saveError}
      onComplete={finishOnboarding}
    />,
  );
  if (!store.ready) return <LoadingScreen key="journal" label="Opening your journal…" />;
  return (
    <Theme.Provider value={c}>
      <SafeAreaView style={{ flex: 1, backgroundColor: c.bg }}>
        <StatusBar style={isDark ? "light" : "dark"} />
        {page.name !== "CourseRun" && page.name !== "Learn" && <View
          style={{
            ...between,
            paddingHorizontal: 18,
            paddingVertical: 8,
            borderBottomWidth: 1,
            borderColor: c.line,
          }}
        >
          {brand()}
          {profileButton}
        </View>}
        {stack.map((r, i) => r.name === "Learn" ? (
          <View key={i + r.name} style={{ flex: 1, display: i === stack.length - 1 ? "flex" : "none" }}>
            {!!store.error && <T color={c.accent}>{store.error}</T>}
            {body(r)}
          </View>
        ) : r.name === "Collection" ? (
          <View key={i + r.name} style={{ flex: 1, display: i === stack.length - 1 ? "flex" : "none" }}>{body(r)}</View>
        ) : r.name === "CourseRun" ? (
          <View key={i + r.name + r.course + r.target} style={{ flex: 1, display: i === stack.length - 1 ? "flex" : "none" }}>{body(r)}</View>
        ) : (
          <ScrollView
            key={i + r.name + (r.subject || "") + (r.filter || "")}
            ref={r.name === "Quiz" ? quizScroll : undefined}
            style={{
              flex: 1,
              display: i === stack.length - 1 ? "flex" : "none",
            }}
            contentContainerStyle={{
              alignItems: "center",
              paddingHorizontal: 17,
              paddingTop: 18,
              paddingBottom: 32,
            }}
            keyboardShouldPersistTaps="handled"
          >
            <View style={{ width: "100%", gap: 19 }}>
              {i > 0 && (
                <Tap
                  onPress={back}
                  style={{ ...row, minHeight: 40, alignSelf: "flex-start" }}
                >
                  <ArrowLeft color={c.muted} size={17} />
                  <T color={c.muted}>Back</T>
                </Tap>
              )}
              <View style={between}>
                <View style={{ flex: 1, gap: 6 }}>
                  <Label>
                    {r.name === "Home"
                      ? new Date()
                          .toLocaleDateString("en-US", {
                            weekday: "long",
                            month: "long",
                            day: "numeric",
                          })
                          .toUpperCase()
                      : jp[r.name]}
                  </Label>
                  <T display size={34}>
                    {r.name === "Deck" ? r.deck.kind === "Grammar" ? "Grammar lesson" : r.deck.kind + " cards" : titles[r.name]}
                  </T>
                </View>
                {r.name !== "Home" && r.name !== "Deck" && r.name !== "Library" && <View style={row}>
                  <View
                    style={{
                      ...row,
                      gap: 5,
                      borderWidth: 1,
                      borderColor: c.line,
                      borderRadius: 22,
                      paddingHorizontal: 11,
                      paddingVertical: 7,
                    }}
                  >
                    <Flame size={15} color={c.accent} />
                    <T size={12} bold>
                      {streakDays} day streak
                    </T>
                  </View>
                </View>}
              </View>
              {!!store.error && <T color={c.accent}>{store.error}</T>}
              {body(r)}
            </View>
          </ScrollView>
        ))}
        {page.name !== "CourseRun" && <View
          style={{
            ...row,
            gap: 0,
            borderTopWidth: 1,
            borderColor: c.line,
            padding: 4,
            backgroundColor: c.surface,
          }}
        >
          {nav()}
        </View>}
        {preview && page.name === "Collection" &&
          <KanjiPreview entry={preview} speed={data.speed} close={() => previewKanji(undefined)}
            state={characterStatus(data.kana[learner + (preview.level ? ":Kanji:" + preview.level : ":Radicals")]?.cards[preview.term], Date.now())} />}
        {page.name !== "Hiragana" && page.name !== "Katakana" &&
          !(page.name === "Collection" && (page.shelf.kind === "Radicals" || (page.shelf.kind === "Kanji" && page.shelf.scope !== "All"))) && celebration}
      </SafeAreaView>
    </Theme.Provider>
  );
}
