import type { LessonBlock, TeachingExample } from "../../../../_shared/course.ts";
import { courseById } from "../catalog.ts";
import { authorLesson, explain, select, write, type Drill, type Lesson } from "../model.ts";
import { dictation, listenMeaning, produce } from "../multimodal.ts";
import { order } from "../n5-units.ts";

const course = courseById("japanese-foundations", 5)!;
const firstKana = course.chapters[0].lessons.find(lesson => lesson.id === "hira-a-k")!;
const kana: Lesson = {
  ...firstKana,
  blocks: firstKana.blocks.map(block => block.kind === "kana" && block.title === "Five vowel sounds" ? {
    ...block, characters: block.characters.map(character => character.glyph === "あ" ? {
      ...character, note: "Keep your mouth open and say a in one steady beat.",
    } : character),
    examples: [{ glyph: "あ", word: "あい", meaning: "Love. Read あ (a), then い (i)." }],
  } : block),
};

const water: TeachingExample = { segments: [
  { text: "水", reading: "みず", note: "Water, the direct object" }, { text: "を", target: true, note: "Connects the direct object to the action" },
  { text: "飲みます。", reading: "のみます", note: "Drink, in the polite form" },
], translation: "I drink water.", audio: "水を飲みます。" };
const teachObject: LessonBlock = {
  kind: "grammar", title: "Mark the object", explanation: "Put を after the thing the action affects. In this sentence, that thing is the water.",
  pattern: "Object + を + verb", example: water,
  contrast: { segments: [{ text: "学校", reading: "がっこう" }, { text: "に", target: true }, { text: "行きます。" }],
    translation: "I go to school. Here に marks the destination." },
};
const matching: Drill = (key, role, index) => {
  const item = order("Match each word with its meaning.", ["Water", "Bread", "Tea"],"水 means water, パン means bread, and お茶 means tea.")(key, role, index);
  return { ...item, presentation: { kind: "matching", cues: ["水", "パン", "お茶"] }, question: { ...item.question, instruction: "Pair each Japanese word with its meaning." } };
};
const correction: Drill = (key, role, index) => {
  const text = produce("Rewrite this as ‘I drink water’: 水に飲みます。", "水を飲みます。", ["みずをのみます"],["I drink water"],
    "Water is what you drink. Put を after 水. In 学校に行きます, に marks where you go.")(key, role, index);
  return { ...text, presentation: { kind: "correction" } };
};
const object = authorLesson("N5", {
  id: "object-place", title: "Using the particle を", kind: "grammar", concept: "grammar:o", subject: "Grammar", skill: "particle",
  outcome: "Identify the direct object and write polite action sentences with を.", requireApplication: true,
  blocks: [
    { kind: "vocabulary", title: "A word for drinking", term: { text: "飲む", reading: "のむ" }, meaning: "To drink", audio: "飲む",
      example: water, note: "飲む is the dictionary form. In a polite sentence, use 飲みます." },
    { kind: "kanji", title: "Read 水 in a familiar word", term: { text: "水", reading: "みず" }, meaning: "Water", audio: "水", example: water },
    { kind: "conjugation", title: "Make the action polite", explanation: "The polite form uses the stem followed by ます.",
      forms: [
        { before: "飲む", after: [{ text: "飲み" }, { text: "ます", target: true }], label: "飲む uses the stem 飲み" },
        { before: "食べる", after: [{ text: "食べ" }, { text: "ます", target: true }], label: "Drop る from 食べる" },
      ] },
    teachObject,
  ],
  recall: select("Which thing is the direct object in 本を読みます。?", "本", ["を", "読みます", "私"],"本 is what you read. を follows it."),
  apply: write("Complete 水＿＿飲みます。 to say ‘I drink water’.", "を", "を marks the water as the object of drinking.", {
    hints: ["Find the thing acted on by 飲みます.", "Object + particle + action. The blank connects 水 to 飲みます.", "A different example is パンを食べます。"],
    wrong: [{ text: "に", error: "PARTICLE_ERROR" }],
  }),
  repair: correction,
  practice: [
    order("Build ‘I eat bread’ in polite Japanese.", ["パン", "を", "食べます", "。"],"Place を between the bread and the action."),
    produce("I drink water every morning.", "毎朝、水を飲みます。", ["わたしは毎朝水を飲みます", "毎朝みずをのみます"],
      ["I drink water every morning"],"毎朝 gives the time. 水を marks the object, and 飲みます expresses the polite habit."),
    matching,
  ],
  check: write("Complete パン＿＿食べます。", "を", "パン is the object of eating."),
  alternate: correction,
});

const exchange = "店員：何を飲みますか。\n客：お茶を飲みます。";
const dialog: Drill = (key, role, index) => {
  const question = write("Respond as the customer. Say ‘I’ll drink water’ politely.", "水を飲みます。", "Use 水を before 飲みます。", {
    variants: ["みずをのみます。", "私は水を飲みます。"],instruction: "Reply in Japanese.",
  })(key, role, index);
  return { ...question, presentation: { kind: "conversation", speaker: "Café attendant", context: [{ text: "何を飲みますか。" }] } };
};
const everyday = authorLesson("N5", {
  id: "routine-reading", title: "Understanding everyday Japanese", kind: "reading", concept: "course:n5:cafe-dialogue",
  subject: "Reading", skill: "comprehension", outcome: "Identify a drink in a café exchange and answer a simple question.", requireApplication: true,
  blocks: [
    explain("A café exchange", "A question ending in か invites a reply. を marks the drink after 何 or after a drink name."),
    { kind: "dialogue", title: "What will you drink?", japanese: exchange, english: "Attendant: What will you drink? Customer: I’ll have tea." },
  ],
  recall: select("What does the customer drink?", "Tea", ["Water", "Coffee", "Milk"],"お茶 means tea.", exchange),
  apply: write("Name the drink in the reply.", "お茶", "The customer says お茶を飲みます。", {
    context: exchange, english: ["tea"],variants: ["おちゃ"],instruction: "Give the drink in Japanese or English.",
  }),
  repair: select("Which word refers to the customer?", "客", ["店員", "お茶", "何"],"客 labels the customer’s line.", exchange),
  practice: [
    listenMeaning("dialogue-listening", { transcript: "水を飲みます。", meaning: "I’ll drink water." }, "What will the speaker drink?",
      "水", ["water"],"水 is water.", ["みず"]),
    dictation({ transcript: "お茶を飲みます。", meaning: "I’ll drink tea." }, "Write what the speaker says.", "お茶を飲みます。",
      ["おちゃをのみます"],"Listen for お茶, followed by を and the polite verb."),
    dialog,
  ],
  check: select("Which drink is named in 客：コーヒーを飲みます。?", "Coffee", ["Water", "Tea", "Milk"],"コーヒー means coffee."),
  alternate: write("What does 水 mean in 水を飲みます。?", "水", "水 means water.", { english: ["water"],variants: ["みず"] }),
});

export const referenceLessons = { kana, object, everyday } as const;

