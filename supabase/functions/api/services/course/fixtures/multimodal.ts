import type { AudioDialogue } from "../../../../_shared/smart.ts";
import { courseById } from "../catalog.ts";
import { authorLesson, explain, select, write } from "../model.ts";
import { dictation, listenChoice, listenMeaning, produce } from "../multimodal.ts";

const course = courseById("japanese-foundations", 5)!;
const firstSounds = course.chapters[0].lessons.find(lesson => lesson.id === "hira-a-k")!;
const recognizeVowel = listenChoice("audio-recognition", { transcript: "あ", meaning: "A single vowel sound" },
  "Which sound did you hear?", "あ", ["お", "う", "え"], "あ is the open vowel a.");
const supportedWord = write("Recall the word ‘love’ in Japanese kana.", "あい", "This word has two beats, あ and い.",
  { assistedKana: "hiragana", meaningOnly: ["love"], instruction: "Use hiragana. Romaji conversion is available for assisted practice." });
const sounds = { ...firstSounds, questions: [
  recognizeVowel({ objective: firstSounds.objectives[0], level: "N5", subject: "Vocabulary" }, "apply", 90),
  ...firstSounds.questions,
  supportedWord({ objective: firstSounds.objectives[0], level: "N5", subject: "Vocabulary" }, "apply", 91),
] };
const word = { transcript: "水", speechText: "みず", meaning: "Water" };
const beverage = { transcript: "毎朝、水を飲みます。", speechText: "まいあさ、みずをのみます。", meaning: "I drink water every morning." };
const bread = { transcript: "パンを食べます。", speechText: "パンをたべます。", meaning: "I eat bread." };

const vocabulary = authorLesson("N5", {
  id: "lab-familiar-vocabulary", title: "Hear familiar words", kind: "vocabulary", skill: "production", subject: "Vocabulary",
  concept: "course:n5:lab-water", outcome: "Recognize the sound, meaning and written forms of familiar vocabulary.",
  blocks: [
    { kind: "kanji", title: "Water", term: { text: "水", reading: "みず" }, meaning: "Water", audio: "水", speechText: "みず" },
    { kind: "vocabulary", title: "A book", term: { text: "本", reading: "ほん" }, meaning: "Book", audio: "本", speechText: "ほん" },
    { kind: "vocabulary", title: "Bread", term: { text: "パン" }, meaning: "Bread", audio: "パン" },
  ],
  recall: listenChoice("word-recognition", word, "Which word did you hear?", "水", ["本", "パン"], "みず is the reading of 水 here."),
  apply: write("Write the Japanese word for water.", "水", "水 and みず express the same word.",
    { variants: ["みず"], meaningOnly: ["water"], assistedKana: "hiragana", instruction: "Use kanji or hiragana." }),
  repair: select("Which word means book?", "本", ["水", "パン"], "ほん is a book."),
  practice: [
    listenMeaning("audio-meaning", word, "What does this word mean?", "水", ["water"], "みず means water.", ["みず"]),
    dictation({ ...word, level: 2 }, "Type the word you hear.", "水", ["みず"], "Write 水 or みず.", ["water"]),
  ],
  check: write("Type the reading of 本 (book).", "ほん", "In this word, 本 is read ほん."),
  alternate: write("Type the word for water.", "水", "水 is read みず.", { variants: ["みず"] }),
});

const daily = authorLesson("N5", {
  id: "lab-daily-actions", title: "Hear familiar actions", kind: "listening", skill: "particle", subject: "Listening",
  concept: "course:n5:lab-daily-actions", outcome: "Understand a drink or meal and reproduce the action in a sentence.",
  blocks: [
    { kind: "example", title: "Every morning", japanese: beverage.transcript, english: beverage.meaning, audio: beverage.transcript, speechText: beverage.speechText },
    { kind: "example", title: "Eating bread", japanese: bread.transcript, english: bread.meaning, audio: bread.transcript, speechText: bread.speechText },
    { kind: "example", title: "Reading a book", japanese: "本を読みます。", english: "I read a book.", audio: "本を読みます。", speechText: "ほんをよみます。" },
  ],
  recall: listenChoice("listening", beverage, "What does the speaker drink?", "Water", ["Coffee", "Tea"], "水, pronounced みず, is water."),
  apply: write("水＿＿飲みます。 Add the direct-object particle.", "を", "The water is the object of the action."),
  repair: select("Which word is affected by the action in パンを食べます。?", "パン", ["食べます", "を"], "パン names what is eaten."),
  practice: [
    dictation({ ...beverage, level: 4 }, "Type what you hear.", beverage.transcript,
      ["まいあさみずをのみます", "毎朝みずを飲みます"], "毎朝 gives the time. 水を names the object of 飲みます.", [beverage.meaning]),
    produce("Say ‘I eat bread’ politely in Japanese.", bread.transcript, ["パンをたべます"], [bread.meaning], "パンを marks the food as the object of 食べます."),
    listenMeaning("practical-listening", { transcript: "あしたの朝、八時に駅に行きます。", speechText: "あしたのあさ、はちじにえきにいきます。", meaning: "I’m going to the station at eight tomorrow morning." },
      "When will the speaker go to the station?", "明日の朝八時", ["tomorrow morning at eight", "tomorrow at eight in the morning", "tomorrow at 8 am"],
      "明日の朝 is tomorrow morning. 八時 is eight o’clock.", ["あしたのあさはちじ", "明日の朝、八時"]),
  ],
  check: write("パン＿＿食べます。 Add the object particle.", "を", "The bread is the object of 食べます."),
  alternate: select("What is the action in 本を読みます。?", "Reading", ["Eating", "Drinking"], "読みます is the polite form of 読む."),
});

const lines = [
  { id: "l1", speakerId: "staff", speaker: "Staff", transcript: "いらっしゃいませ。", translation: "Welcome." },
  { id: "l2", speakerId: "customer", speaker: "Customer", transcript: "コーヒーをください。", translation: "Coffee, please." },
  { id: "l3", speakerId: "staff", speaker: "Staff", transcript: "はい、どうぞ。", translation: "Here you are." },
];
const dialogue: AudioDialogue = { id: "lab-cafe-a", version: 1, title: "At a Japanese café", allowLinePlayback: true,
  lines: lines.map(line => ({ id: line.id, speakerId: line.speakerId, speaker: line.speaker, audio: { source: "device", script: line.transcript } })) };
const cafe = authorLesson("N5", {
  id: "lab-cafe", title: "A café exchange", kind: "listening", skill: "listeningComprehension", subject: "Listening", concept: "course:n5:lab-cafe",
  outcome: "Identify a familiar item in a short order and respond politely.",
  blocks: [
    explain("A café order", "いらっしゃいませ is a greeting from the staff. An item followed by をください makes a polite request."),
    { kind: "dialogue", title: "Listen to the exchange", dialogue,
      japanese: lines.map(line => line.transcript).join("\n"), english: lines.map(line => line.translation).join("\n") },
  ],
  recall: listenChoice("dialogue-listening", { transcript: lines.map(line => line.transcript).join(" "), meaning: "The customer orders a coffee.", dialogue, lines },
    "What did the customer order?", "Coffee", ["Green tea", "Water"], "コーヒー is coffee, and をください makes it a request."),
  apply: listenChoice("appropriate-response", { transcript: "何を飲みますか。", meaning: "What will you drink?" }, "Which reply fits?",
    "お茶を飲みます。", ["学生です。", "駅に行きます。"], "The question asks what you will drink."),
  repair: select("Which phrase requests something politely?", "をください", ["と言います", "に行きます"], "An item followed by をください makes a request."),
  check: select("Which item is requested in 水をください。?", "Water", ["Tea", "Coffee"], "水 means water."),
  alternate: write("What does お茶 mean?", "お茶", "お茶 means tea.", { variants: ["おちゃ"], english: ["tea"] }),
});

const shadowing = {
  kind: "speaking" as const, title: "Listen and repeat", japanese: "日本語を勉強します。", english: "I study Japanese.",
  audio: "日本語を勉強します。", speechText: "にほんごをべんきょうします。", focus: "Compare the timing with the model at your own pace.",
};

export const multimodalFixtures = { sounds, vocabulary, daily, cafe, shadowing };
