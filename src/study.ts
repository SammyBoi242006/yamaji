import type { ExerciseType, LearningMode, LearningSubject, MockSection } from "../supabase/functions/_shared/learning";

export const levels = ["N5", "N4", "N3", "N2", "N1"] as const;
export type Level = (typeof levels)[number];
export const subjects = ["Kanji", "Vocabulary", "Grammar"] as const;
export type Subject = (typeof subjects)[number];
export const practiceSubjects = [...subjects, "Radicals"] as const;
export type PracticeSubject = (typeof practiceSubjects)[number];
export const modes = [...subjects, "Reading", "Listening"] as const;
export type Mode = (typeof modes)[number];
export type PracticeSkill = Extract<Mode, "Reading" | "Listening">;
export const practiceFilters = [...practiceSubjects, "Reading", "Listening"] as const;
export const motifs = {
  Kanji: "字",
  Vocabulary: "語",
  Grammar: "文",
  Reading: "読",
  Listening: "聴",
};
export const descriptions = {
  Kanji: "Characters & readings",
  Vocabulary: "Words & expressions",
  Grammar: "Patterns & particles",
  Reading: "Read a short passage",
  Listening: "Listen for meaning",
};
export type Entry = {
  id: string;
  subject: Subject;
  level: Level;
  term: string;
  reading: string;
  meaning: string;
  example: string;
  translation: string;
};
type Row = [Level, string, string, string, string, string];
const rows: Record<Subject, Row[]> = {
  Kanji: [
    ["N5", "山", "やま", "mountain", "山が見えます。", "I can see a mountain."],
    ["N5", "水", "みず", "water", "水を飲みます。", "I drink water."],
    ["N5", "月", "つき", "moon", "月がきれいです。", "The moon is beautiful."],
    ["N4", "旅", "たび", "journey", "旅が始まります。", "The journey begins."],
    ["N3", "岸", "きし", "shore", "岸まで泳いだ。", "I swam to the shore."],
    [
      "N2",
      "峰",
      "みね",
      "peak",
      "白い峰が見える。",
      "A white peak is visible.",
    ],
    [
      "N1",
      "岬",
      "みさき",
      "cape",
      "岬に灯台がある。",
      "There is a lighthouse on the cape.",
    ],
  ],
  Vocabulary: [
    [
      "N5",
      "朝",
      "あさ",
      "morning",
      "朝はお茶を飲みます。",
      "I drink tea in the morning.",
    ],
    [
      "N5",
      "道",
      "みち",
      "road",
      "この道を歩きます。",
      "I walk along this road.",
    ],
    ["N5", "空", "そら", "sky", "空は青いです。", "The sky is blue."],
    [
      "N4",
      "景色",
      "けしき",
      "scenery",
      "山の景色が好きです。",
      "I like mountain scenery.",
    ],
    [
      "N3",
      "登山",
      "とざん",
      "mountain climbing",
      "週末は登山をします。",
      "I go mountain climbing on weekends.",
    ],
    [
      "N2",
      "尾根",
      "おね",
      "ridge",
      "尾根を歩いた。",
      "I walked along the ridge.",
    ],
    [
      "N1",
      "静寂",
      "せいじゃく",
      "stillness",
      "森は静寂に包まれた。",
      "Stillness enveloped the forest.",
    ],
  ],
  Grammar: [
    [
      "N5",
      "～たい",
      "たい",
      "want to do",
      "日本に行きたいです。",
      "I want to go to Japan.",
    ],
    [
      "N5",
      "～ませんか",
      "ませんか",
      "invite someone",
      "一緒に歩きませんか。",
      "Would you like to walk together?",
    ],
    [
      "N5",
      "～から",
      "から",
      "because",
      "暑いから、水を飲みます。",
      "I drink water because it is hot.",
    ],
    [
      "N4",
      "～ながら",
      "ながら",
      "while doing",
      "歌いながら歩きます。",
      "I walk while singing.",
    ],
    [
      "N3",
      "～たびに",
      "たびに",
      "every time",
      "山を見るたびに思い出す。",
      "I remember every time I see the mountain.",
    ],
    [
      "N2",
      "～つつある",
      "つつある",
      "be gradually changing",
      "雪が解けつつある。",
      "The snow is gradually melting.",
    ],
    [
      "N1",
      "～を皮切りに",
      "をかわきりに",
      "starting with",
      "京都を皮切りに各地を巡った。",
      "Starting in Kyoto, I toured several regions.",
    ],
  ],
};
export const entries: Entry[] = subjects.flatMap((subject) =>
  rows[subject].map(
    ([level, term, reading, meaning, example, translation]) => ({
      id: subject + term,
      subject,
      level,
      term,
      reading,
      meaning,
      example,
      translation,
    }),
  ),
);
export type Question = {
  id: string;
  prompt: string;
  answer: string;
  options: string[];
  optionIds?: string[];
  level?: Level;
  audio?: string;
  itemKey?: string;
  type?: ExerciseType;
  subject?: LearningSubject;
  section?: MockSection;
  term?: string;
  passage?: string;
  explanation?: string;
};
export function shuffle<T>(items: T[]): T[] {
  const list = [...items];
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}
export function questions(mode: Mode, level: Level): Question[] {
  const source = entries.filter(
    (e) =>
      e.subject ===
      (mode === "Reading" || mode === "Listening" ? "Vocabulary" : mode),
  );
  return shuffle(source.filter((e) => e.level === level)).map((e) => {
    const sentence = mode === "Reading" || mode === "Listening";
    const key = sentence ? "translation" : "meaning";
    return {
      id: e.id,
      prompt:
        mode === "Listening"
          ? "What did you hear?"
          : sentence
            ? e.example
            : e.term,
      answer: e[key],
      audio: mode === "Listening" ? e.example : undefined,
      options: shuffle([
        e[key],
        ...shuffle(source.filter((v) => v.id !== e.id))
          .slice(0, 2)
          .map((v) => v[key]),
      ]),
    };
  });
}
export function practiceQuestions(
  mode: Subject,
  selectedLevels: Level[],
  count: number,
): Question[] {
  const pool = selectedLevels.flatMap((level) => questions(mode, level));
  if (pool.length === 0) return [];
  const result: Question[] = [];
  while (result.length < count) {
    result.push(
      ...shuffle(pool)
        .slice(0, count - result.length)
        .map((question) => ({
          ...question,
          id: `${question.id}-${result.length}`,
        })),
    );
  }
  return result;
}
export type Session = {
  learner?: string;
  id: string;
  time: number;
  mode: Mode | "Radicals" | "Mixed";
  subjects?: readonly LearningSubject[];
  activity?: LearningMode;
  level: Level;
  levels?: Level[];
  seconds: number;
  answers: { question: Question; choice: string; correct?: boolean }[];
};
export const isCorrect = (answer: Session["answers"][number]) =>
  answer.correct ?? (!!answer.choice && answer.choice === answer.question.answer);
export const score = (s: Session) =>
  s.answers.filter(isCorrect).length;

export const xpPerAnswer = 10;
export const samuraiRanks = [
  { title: "The Broken Samurai", threshold: 0 },
  { title: "The Wandering Samurai", threshold: 500 },
  { title: "The People's Hope", threshold: 1_500 },
  { title: "The Unyielding Wind", threshold: 3_000 },
  { title: "The Shadow Samurai", threshold: 5_500 },
  { title: "The Hero of Tsushima", threshold: 9_000 },
  { title: "The Avenging Guardian", threshold: 14_000 },
  { title: "The Phantom Samurai", threshold: 21_000 },
  { title: "The Demon's Blade", threshold: 31_000 },
  { title: "The Raging Storm", threshold: 45_000 },
].map((rank, index) => ({ ...rank, index }));

export function studyRank(history: readonly Session[], learner?: string) {
  const sessions = history.filter(s => !s.learner || s.learner === learner);
  const xp = sessions.reduce((total, s) => total + xpPerAnswer * score(s), 0);
  const next = samuraiRanks.find(rank => rank.threshold > xp);
  const current = samuraiRanks[(next?.index ?? samuraiRanks.length) - 1];
  return {
    current, next, xp, sessions: sessions.length,
    progress: next ? (xp - current.threshold) / (next.threshold - current.threshold) : 1,
  };
}

export type QuizSubject = typeof practiceFilters[number];

export function quizBreakdown(sessions: Session[]) {
  const empty = () => ({ total: 0, correct: 0, skipped: 0 });
  const overall = empty();
  const subjects = practiceFilters.map(subject => ({ subject, ...empty(), sessions: [] as Session[] }));
  for (const session of sessions) {
    for (const answer of session.answers) {
      // Listening reuses passage questions, but is a separate skill in the journal.
      const kind = session.mode === "Listening" ? "Listening" : answer.question.subject ?? session.mode;
      const group = subjects.find(row => row.subject === kind);
      if (group && group.sessions.at(-1) !== session) group.sessions.push(session);
      for (const counts of group ? [overall, group] : [overall]) {
        counts.total++;
        if (isCorrect(answer)) counts.correct++;
        else if (!answer.choice) counts.skipped++;
      }
    }
  }
  return { overall, subjects, seconds: sessions.reduce((n, s) => n + s.seconds, 0) };
}

export function reviewAnswers(session: Session) {
  return session.answers.map((answer, index) => {
    const { question, choice } = answer;
    const prompt = question.audio || question.prompt;
    const item = { number: index + 1, prompt };
    if (isCorrect(answer)) return { ...item, right: true as const, correct: choice || question.answer };
    const text = question.explanation?.trim().replace(/\s+/g, " ") ?? "";
    const formation = question.type === "grammar" && text.split(" Formation: ")[1];
    const reason = formation ? "Use the pattern " + formation : text.replace(" is the catalog entry for ", " means ");
    const explanation = reason.match(/^.*?[.!?。！？](?=\s|$)/u)?.[0] || reason ||
      (question.audio || session.mode === "Reading" ? `“${prompt}” translates to “${question.answer}”.` :
        `“${prompt}” means “${question.answer}”.`);
    return { ...item, right: false as const, choice, correct: question.answer, explanation };
  });
}
export const sessionTitle = (s: Session) => s.activity === "mock" ? "Sample test" : s.activity === "focus" ? "Focused practice" : s.subjects?.join(" + ") || s.mode;
export const dateKey = (time: number) => new Date(time).toDateString();
export type StudyActivity = { time: number };

export function streak(history: readonly StudyActivity[], today = new Date()) {
  const days = new Set(history.map((s) => dateKey(s.time)));
  const d = new Date(today);
  let count = 0;
  if (!days.has(d.toDateString())) d.setDate(d.getDate() - 1);
  while (days.has(d.toDateString())) {
    count++;
    d.setDate(d.getDate() - 1);
  }
  return count;
}

export function studyCalendar(history: readonly StudyActivity[], today = new Date()) {
  const sessionsByDay = new Map<string, number>();
  for (const session of history) {
    const key = dateKey(session.time);
    sessionsByDay.set(key, (sessionsByDay.get(key) ?? 0) + 1);
  }

  const yearDays = 365;
  const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() - (yearDays - 1), 12);
  const firstWeekday = date.getDay();
  const days = Array.from({ length: yearDays }, (_, index) => {
    const key = date.toDateString();
    const day = {
      key,
      week: Math.floor((firstWeekday + index) / 7),
      weekday: date.getDay(),
      monthLabel: date.getDate() === 1 ? date.toLocaleDateString("en-US", { month: "short" }) : null,
      sessions: sessionsByDay.get(key) ?? 0,
      isToday: index === yearDays - 1,
    };
    date.setDate(date.getDate() + 1);
    return day;
  });
  return {
    days,
    weekCount: days[days.length - 1].week + 1,
    activeDays: days.filter((day) => day.sessions > 0).length,
    streakDays: streak(history, today),
  };
}

export function studyWeek(history: readonly StudyActivity[], today = new Date()) {
  const studied = new Set(history.map(({ time }) => dateKey(time)));
  const mondayOffset = (today.getDay() + 6) % 7;
  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() + index - mondayOffset, 12);
    return { date, studied: index <= mondayOffset && studied.has(date.toDateString()), isToday: index === mondayOffset };
  });
}

export function streakActivity(practice: readonly StudyActivity[], lessons: Record<string, number>, resetAt?: number) {
  if (resetAt === undefined) return { practice, lessons };
  return {
    practice: practice.filter(({ time }) => time >= resetAt),
    lessons: Object.fromEntries(Object.entries(lessons).filter(([, time]) => time >= resetAt)),
  };
}

export function lessonStreak(practice: readonly StudyActivity[], lessons: Record<string, number>, runId: string | undefined,
  finishedAt?: number) {
  const finished = runId ? lessons[runId] ?? finishedAt : finishedAt;
  if (finished === undefined || !Number.isFinite(finished)) return;
  const date = new Date(finished);
  const previousLessons = Object.entries(lessons).filter(([id, time]) =>
    time < finished || time === finished && (!runId || id !== runId));
  const previousPractice = practice.filter(({ time }) => time <= finished);
  const before = [...previousPractice, ...previousLessons.map(([, time]) => ({ time }))];
  const throughLesson = [...before, { time: finished }];
  const isPractice = (id: string) => /^(smart|pairs|reviews|card):/.test(id);
  const practiceCount = previousLessons.filter(([id]) => isPractice(id)).length + Number(!!runId && isPractice(runId));
  return {
    days: streak(throughLesson, date),
    day: date.toDateString(),
    advanced: !before.some(({ time }) => dateKey(time) === date.toDateString()),
    week: studyWeek(throughLesson, date),
    activeDays: new Set(throughLesson.map(({ time }) => dateKey(time))).size,
    lessons: previousLessons.length + Number(!!runId) - practiceCount,
    practice: previousPractice.length + Number(!runId) + practiceCount,
  };
}

export function nextStreakCelebration(result: ReturnType<typeof lessonStreak>, celebratedDay?: string, today = new Date()) {
  return result?.advanced && result.day === today.toDateString() && celebratedDay !== result.day ? result.day : undefined;
}
