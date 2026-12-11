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
export const sessionTitle = (s: Session) => s.activity === "mock" ? "Mock test" : s.activity === "focus" ? "Focused practice" : s.subjects?.join(" + ") || s.mode;
export const dateKey = (time: number) => new Date(time).toDateString();
export function streak(history: Session[]) {
  const days = new Set(history.map((s) => dateKey(s.time)));
  const d = new Date();
  let count = 0;
  if (!days.has(d.toDateString())) d.setDate(d.getDate() - 1);
  while (days.has(d.toDateString())) {
    count++;
    d.setDate(d.getDate() - 1);
  }
  return count;
}
