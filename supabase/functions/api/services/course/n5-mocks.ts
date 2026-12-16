import { type Chapter, type Drill, select } from "./model.ts";
import { hear, unitChapter } from "./n5-units.ts";
import { material } from "./n5-material.ts";

// Each form has four scored domains. Audio practice remains outside the written score.
const forms = [
  {
    words: [5, 9, 10, 13, 18, 19, 24, 25, 28, 29],
    grammar: [
      ["父は学校___日本語を話します。 (at school)", "で", "を", "が", "と"],
      ["友だち___本を読みます。 (together)", "と", "が", "を", "の"],
      ["きのうは雨___。", "でした", "ます", "くない", "ました"],
      ["いすの下にねこが___。", "います", "あります", "します", "です"],
      ["きょうはもうごはんを___。 (finished)", "食べました", "食べたい", "食べて", "食べません"],
    ],
    passage:
      "土よう日、ミナさんは午前九時に父とえきに行きます。十時の電車で山に行きます。おひるは山でパンを食べます。午後四時にいえにかえります。",
    reading: [
      ["いつ山に行きますか。", "土よう日", "月よう日", "火よう日", "金よう日"],
      ["誰とえきに行きますか。", "父", "先生", "母", "友だち"],
      ["何時の電車ですか。", "十時", "九時", "四時", "七時"],
      ["どこでパンを食べますか。", "山", "えき", "いえ", "学校"],
      ["何時にいえにかえりますか。", "午後四時", "午前九時", "午前十時", "午後七時"],
    ],
    listening: [
      [
        "水を二つください。",
        "Two waters, please.",
        "What was ordered?",
        "Two waters",
        "One tea",
        "Two coffees",
        "One water",
      ],
      [
        "あしたは八時に来てください。",
        "Please come at eight tomorrow.",
        "When should you arrive?",
        "Tomorrow at eight",
        "Today at eight",
        "Tomorrow at seven",
        "Today at seven",
      ],
      [
        "この本は誰のですか。",
        "Whose book is this?",
        "Choose the reply.",
        "わたしのです",
        "三時です",
        "ここです",
        "月よう日です",
      ],
      [
        "雨ですから、バスで行きましょう。",
        "It is raining, so let’s take the bus.",
        "How will they travel?",
        "Bus",
        "Train",
        "Car",
        "On foot",
      ],
    ],
  },
  {
    words: [6, 11, 12, 14, 22, 26, 36, 37, 41, 44],
    grammar: [
      ["いもうとは七時___おきます。", "に", "を", "が", "の"],
      ["学校の前___大きい木があります。", "に", "を", "と", "が"],
      ["このへやはしずか___。 (polite present)", "です", "な", "くて", "ます"],
      ["かばんはつくえの上に___。", "あります", "います", "読みます", "聞きます"],
      ["土よう日にいっしょにえいがを___。 (invitation)", "見ませんか", "見た", "見ている", "見ませんでした"],
    ],
    passage:
      "きょうは水よう日です。本のみせは午前十時から午後六時までです。木よう日は休みです。リナさんはきょう午後二時に友だちとみせに行きます。日本語の本をかいます。",
    reading: [
      ["きょうは何よう日ですか。", "水よう日", "木よう日", "火よう日", "土よう日"],
      ["みせは何時までですか。", "午後六時", "午前十時", "午後二時", "午後四時"],
      ["いつみせは休みですか。", "木よう日", "水よう日", "金よう日", "日よう日"],
      ["リナさんは誰と行きますか。", "友だち", "母", "父", "先生"],
      ["リナさんは何をかいますか。", "本", "かばん", "かぎ", "ペン"],
    ],
    listening: [
      [
        "コーヒーをひとつください。",
        "One coffee, please.",
        "What does the customer want?",
        "One coffee",
        "Two coffees",
        "Water",
        "Tea",
      ],
      [
        "電車は午後三時半に出ます。",
        "The train leaves at half past three in the afternoon.",
        "When does the train leave?",
        "3.30 pm",
        "3 pm",
        "3.30 am",
        "4 pm",
      ],
      [
        "お名前は何ですか。",
        "What is your name?",
        "How should you answer?",
        "ケンです",
        "日本です",
        "金よう日です",
        "そうです",
      ],
      [
        "かぎはつくえの下にあります。",
        "The key is under the desk.",
        "Where should you look?",
        "Under the desk",
        "On the desk",
        "Inside a bag",
        "Under a chair",
      ],
    ],
  },
];

export function mock(index: number, previous: string): Chapter {
  const form = forms[index], letter = index ? "B" : "A", id = "mock-" + letter.toLowerCase();
  const title = "N5 practice exam " + letter;
  const domains = ["Word meanings", "Word recognition", "Sentence grammar", "Reading for details"];
  const notes = [
    "First recall the meaning of the whole word. In 学生, the two characters together refer to a student.",
    "Picture the object or action before choosing its Japanese label. Check the final kana in verbs.",
    "Find the verb and its ending first. Distinguish the location of an action with で from the location of an object with に.",
    "Locate the requested detail, then read the sentence around it. A closing time marked by まで differs from an opening time marked by から.",
  ];
  const warmups = [
    ["学生", "student", "先生", "teacher"],
    ["本", "book", "車", "car"],
    ["学校で読みます", "I read at school", "学校にいます", "I am at school"],
    ["九時からです", "It starts at nine", "三時までです", "It ends at three"],
  ];
  const chapter = unitChapter(
    id,
    title,
    "Review four skills, then take a 20-question written practice exam. Listening practice is optional.",
    previous,
    domains.map((name, i) => {
      const [jp, en, other, gloss] = warmups[i];
      const [speech, translation, prompt, right, ...wrong] = form.listening[i];
      return {
        id: id + "-" + i,
        title: name,
        goal: name,
        teach: notes[i],
        examples: [[jp, en], [other, gloss]],
        kind: i < 2 ? "vocabulary" : "reading",
        recall: ["Match " + jp, en, [gloss, "Tomorrow", "At home"]],
        apply: ["Write the example for “" + gloss + "”.", other],
        repair: ["Which expression means “" + en + "”?", jp, [other, "ねこ", "水"]],
        check: ["Recall “" + en + "”.", jp],
        another: ["Give the expression for “" + gloss + "”.", other],
        practice: [hear([speech, translation], prompt, right, wrong, translation)],
      };
    }),
    "Mock " + letter + " · Written assessment",
  );
  chapter.challenge = false;
  chapter.practiceMinutes = 30;
  for (const [i, lesson] of chapter.lessons.entries()) {
    lesson.group = "Revision and listening " + letter;
    const drills: Drill[] = i < 2
      ? form.words.slice(i * 5, i * 5 + 5).map((unit, j) => {
        const terms = material[unit - 5].terms;
        const answer = (j + index) % 4;
        const term = terms[answer];
        const other = terms.filter((_, k) => k !== answer);
        return select(
          i ? "Choose the expression for “" + term[2] + "”." : "What does " + term[0] + " mean?",
          term[i ? 0 : 2],
          other.map((t) => t[i ? 0 : 2]),
          term[0] + " — " + term[2],
        );
      })
      : (i === 2 ? form.grammar : form.reading).map(([prompt, right, ...others]) =>
        select(prompt, right, others, notes[i], i === 3 ? form.passage : undefined)
      );
    lesson.assessment = drills.map((drill, j) =>
      drill(
        {
          objective: lesson.objectives[0],
          level: "N5",
          subject: i < 2 ? "Vocabulary" : i === 2 ? "Grammar" : "Reading",
        },
        "assessment",
        j,
      )
    );
  }
  return chapter;
}
