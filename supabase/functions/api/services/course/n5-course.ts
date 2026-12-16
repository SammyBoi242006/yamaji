import { mock } from "./n5-mocks.ts";
import { type Chapter, type Course, type Drill, select, validateCourse, write } from "./model.ts";
import { type Scene, transcribe, unitChapter } from "./n5-units.ts";
import { speakingPreview } from "./n5-c1.ts";
import { material } from "./n5-material.ts";

const sections: [string, string, number][] = [
  ["People and My World", "The Lost Property Office", 4],
  ["Numbers, Money and Time", "Manage Your Day", 6],
  ["Places and Existence", "Find Everything", 4],
  ["Everyday Actions", "A Day in Japanese", 5],
  ["Travel and Getting Around", "A Trip Around Town", 4],
  ["Describe Your World", "Choose Your Favourite", 4],
  ["Past Events and Plain Japanese", "What Happened Yesterday?", 4],
  ["Connect Your Ideas", "Use Japanese Independently", 5],
  ["Japanese in Action", "The Final Summit", 4],
];
const readings: Record<string, string> = {
  "十二": "じゅうに",
  "二十三": "にじゅうさん",
  "三十五": "さんじゅうご",
  "百円": "ひゃくえん",
  "千円": "せんえん",
  "五百円": "ごひゃくえん",
  "中": "なか",
  "行きます": "いきます",
  "来ます": "きます",
  "前": "まえ",
  "後": "あと",
};
// Readings scoped to the authored sentences. Longest matches distinguish compounds and standalone nouns.
const forms: Record<string, string> = {
  ...readings,
  父: "ちち",
  母: "はは",
  先生: "せんせい",
  友: "とも",
  学生: "がくせい",
  本: "ほん",
  誰: "だれ",
  一人: "ひとり",
  二人: "ふたり",
  三人: "さんにん",
  子: "こ",
  今: "いま",
  午前: "ごぜん",
  午後: "ごご",
  七時: "しちじ",
  三時: "さんじ",
  九時: "くじ",
  十時: "じゅうじ",
  六時: "ろくじ",
  半: "はん",
  月よう日: "げつようび",
  火よう日: "かようび",
  水よう日: "すいようび",
  水: "みず",
  上: "うえ",
  下: "した",
  読: "よ",
  食: "た",
  見: "み",
  休: "やす",
  学校: "がっこう",
  毎日: "まいにち",
  行: "い",
  来: "き",
  電車: "でんしゃ",
  車: "くるま",
  入: "はい",
  出: "で",
  大: "おお",
  高: "たか",
  白: "しろ",
  川: "かわ",
  山: "やま",
  名前: "なまえ",
  書: "か",
};
const compounds = new RegExp(Object.keys(forms).sort((a, b) => b.length - a.length).join("|"), "gu");
function kanaAlternatives(jp: string) {
  const kana = jp.replace(compounds, (key) => forms[key]);
  if (/\p{Script=Han}/u.test(kana)) throw new Error("Missing reading for " + jp);
  return kana === jp ? [] : [kana];
}

function compileUnit(index: number, previous: string) {
  const { title, terms, note, scenes } = material[index];
  const number = index + 5;
  const id = "n5-u" + number;
  const glossary = terms.map(([word, reading, en]) => word + (reading ? " (" + reading + ")" : "") + " — " + en).join(
    " · ",
  );
  const sentences = scenes.map(([marked, en]) => {
    const match = marked.match(/\[([^\]]+)\]/);
    if (!match) throw new Error(title);
    const answer = match[1];
    const jp = marked.replace(match[0], answer);
    const kana = forms[answer] || terms.find((t) => t[0] === answer)?.[1] || kanaAlternatives(answer)[0];
    return { answer, kana, jp, en, blank: marked.replace(match[0], "___"), scene: [jp, en] as Scene };
  });
  const [a, b, c] = sentences;
  const meaning = (i: number, label: string) =>
    select(label + " " + terms[i][0], terms[i][2], terms.filter((_, j) => j !== i).map((t) => t[2]), glossary);
  const word = (i: number, label: string) => {
    const [jp, reading, en] = terms[i];
    return write(label + " “" + en + "”", jp, glossary, { variants: reading ? [reading] : [] });
  };
  const fill = (s: typeof a, label: string) =>
    write(label + " " + s.blank + " (" + s.en + ")", s.answer, note, { variants: s.kana ? [s.kana] : [] });
  const understand = (s: typeof a, label: string) =>
    select(label + " " + s.jp, s.en, sentences.filter((t) => t !== s).map((t) => t.en), note);
  const hear = (s: typeof a) =>
    transcribe(s.scene, "Listen and type the Japanese sentence.", kanaAlternatives(s.jp), note);
  const translate = (s: typeof a, label: string) =>
    write(label + " “" + s.en + "”", s.jp, note, {
      instruction: "Use the wording and register from the example.",
      variants: kanaAlternatives(s.jp),
    });
  type Draft = Parameters<typeof unitChapter>[4][number];
  function node(
    n: number,
    kind: Draft["kind"],
    stage: string,
    goal: string,
    teach: string,
    examples: Scene[],
    recall: Drill,
    apply: Drill,
    repair: Drill,
    check: Drill,
    another: Drill,
    practice: Drill[] = [],
  ): Draft {
    return {
      id: id + "-" + n,
      kind,
      title: stage + " · " + title,
      goal,
      teach,
      examples,
      recall,
      apply,
      repair,
      check,
      another,
      practice,
    };
  }
  const lessons = unitChapter(id, title, note, previous, [
    node(
      1,
      "vocabulary",
      "Discover",
      "Recognise and recall words for " + title.toLowerCase(),
      glossary,
      terms.map(([jp, r, en]) => [jp, en, r || undefined]),
      meaning(0, "Choose the meaning of"),
      word(1, "Write the new expression for"),
      meaning(1, "Find the meaning of"),
      word(3, "Supply the Japanese term for"),
      word(2, "Recall the word for"),
      [meaning(2, "Match this expression."), word(3, "Type the word for")],
    ),
    node(
      2,
      "grammar",
      "Understand",
      "Explain the pattern in " + a.jp,
      note,
      [a.scene, b.scene],
      understand(a, "Choose the translation."),
      fill(a, "Complete the example."),
      understand(b, "Compare the second example."),
      fill(c, "Supply the missing form."),
      fill(b, "Restore the phrase."),
    ),
    node(
      3,
      "grammar",
      "Practise",
      "Complete sentences about " + title.toLowerCase(),
      note,
      [b.scene, a.scene],
      fill(a, "Recall the first pattern."),
      fill(b, "Complete this sentence."),
      understand(b, "Read the whole sentence."),
      understand(c, "What does this line mean?"),
      understand(a, "Interpret this message."),
    ),
    node(
      4,
      "application",
      "Apply",
      "Listen and write about " + title.toLowerCase(),
      note,
      [a.scene, b.scene],
      understand(b, "Read the message."),
      translate(a, "Write in Japanese."),
      fill(a, "Restore the missing part."),
      translate(b, "Write the full Japanese sentence."),
      translate(a, "Supply the full sentence."),
      [hear(b)],
    ),
    node(
      5,
      "reading",
      "Checkpoint",
      "Use the vocabulary and sentence pattern together.",
      "Recall the expressions before looking back. Read to the end for the tense and the speaker’s intention.",
      [a.scene],
      meaning(3, "Choose the matching meaning."),
      translate(b, "Reconstruct the Japanese message."),
      fill(b, "Focus on this part."),
      word(0, "Recall the Japanese expression for"),
      word(1, "Give the Japanese for"),
      [fill(a, "Complete the line.")],
    ),
  ]).lessons;
  for (const l of lessons) {
    l.group = title;
    l.references = terms.map((t) => "word:" + t[0]);
  }
  return lessons;
}

export function buildSections() {
  const chapters: Chapter[] = [speakingPreview.chapters[0]];
  let index = 0;
  for (const [title, mission, count] of sections) {
    const id = "c" + (chapters.length + 1);
    const lessons: Chapter["lessons"] = [];
    for (let i = 0; i < count; i++) {
      const previous = lessons.at(-1) ?? chapters.at(-1)!.lessons.at(-1)!;
      lessons.push(...compileUnit(index++, previous.id));
    }
    const assessmentLessons = lessons.filter((_, i) => i % 5 !== 4).map((l) => l.id);
    chapters.push({
      id,
      assessmentLessons,
      title,
      outcome: mission,
      lessons,
      challenge: false,
      checkpointTitle: "Section Challenge · " + mission,
    });
  }
  if (index !== material.length) throw new Error("Unassigned N5 unit");
  for (const i of [0, 1]) chapters.push(mock(i, chapters.at(-1)!.lessons.at(-1)!.id));
  return chapters;
}

export const japanese: Course = {
  id: "n5-japanese",
  level: "N5",
  version: 1,
  title: "Japanese N5",
  description: "Introduce yourself, read everyday messages and take part in conversations.",
  completeEdition: false,
  chapters: buildSections(),
  final: [],
};
validateCourse(japanese);
