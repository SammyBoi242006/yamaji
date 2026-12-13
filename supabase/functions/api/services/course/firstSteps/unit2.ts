import { compare, dictation, discover, kKana, kanaChoice as q, kanaRecall as recall, latinRead as read, note,
  speaking, tiles, vowelKana, wordCard, wordChoice as word, wordMeaning as meaning, wordProduction as produce, type FirstStepsLesson } from "./content.ts";

const [n1, n2, n3, n4, n5, check] = ["U2N1", "U2N2", "U2N3", "U2N4", "U2N5", "U2C"];
const pairs = vowelKana.flatMap((glyph, index) => [glyph, kKana[index]]);

export const unit2: FirstStepsLesson[] = [
  {
    id: "meet-k-sounds", title: "Meet the K sounds", kind: "writing", minutes: 6,
    outcome: "Recognise か, き and く and hear what the k sound adds.", introduces: ["か", "き", "く"], introducesWords: [],
    blocks: [
      note("How sounds grow", "You already know the five vowel sounds. Japanese combines these vowels with other sounds to make new hiragana groups. This group begins with k. Say a → ka, i → ki, and u → ku. Each Japanese character is a separate symbol."),
      discover("か", "Add a k sound before a."),
      discover("き", "Add a k sound before i. Printed and handwritten き can look a little different. Both forms represent ki."),
      discover("く", "Add a k sound before u."),
    ],
    items: [
      q(n1, 1, "glyph", "か", ["あ", "か", "き"]), q(n1, 2, "glyph", "き", ["い", "く", "き"]), q(n1, 3, "glyph", "く", ["く", "う", "か"]),
      q(n1, 4, "reading", "か", ["a", "ka", "ki"]), q(n1, 5, "reading", "き", ["ku", "i", "ki"]), q(n1, 6, "reading", "く", ["u", "ku", "ka"]),
      q(n1, 7, "audio", "き", ["い", "か", "き"]), q(n1, 8, "audio", "く", ["う", "く", "き"]),
    ],
    core: [1, 2, 3, 7, 8],
  },
  {
    id: "complete-k-family", title: "Complete the K family", kind: "writing", minutes: 6,
    outcome: "Recognise け and こ and connect the K family with the five vowels.", introduces: ["け", "こ"], introducesWords: [],
    blocks: [
      discover("け", "Say k and then the short e sound. Listen to how they join in ke."),
      discover("こ", "Say k and then the short, steady o sound."),
      compare("Compare the two families", pairs, "The vowel portion follows the same pattern. The K family begins with a k sound."),
    ],
    items: [
      q(n2, 1, "glyph", "け", ["え", "け", "こ"]), q(n2, 2, "glyph", "こ", ["お", "こ", "か"]),
      q(n2, 3, "reading", "け", ["ke", "e", "ki"]), q(n2, 4, "reading", "こ", ["ku", "o", "ko"]),
      q(n2, 5, "audio", "け", ["え", "こ", "け", "き"]), q(n2, 6, "audio", "こ", ["お", "こ", "か", "く"]),
      q(n2, 7, "glyph", "く", ["こ", "け", "く", "き"]),
      tiles(n2, 8, "Match the five K-row characters to their readings.", ["ko", "ku", "ka", "ke", "ki"], ["ka", "ki", "ku", "ke", "ko"], kKana),
    ],
    core: [1, 2, 5, 6, 7, 8],
  },
  {
    id: "remember-k-sounds", title: "Sounds that belong together", kind: "application", minutes: 7,
    outcome: "Retrieve and combine K-row sounds without a chart.", introduces: [], introducesWords: [],
    blocks: [compare("Sound families", pairs, "Listen to each vowel beside its K sound. The vowel part stays the same.")],
    items: [
      recall(n3, 1, "か", true), recall(n3, 2, "き", true), recall(n3, 3, "く", true), recall(n3, 4, "け", true), recall(n3, 5, "こ", true),
      read(n3, 6, "かき"), read(n3, 7, "くけ"), read(n3, 8, "きこ"),
      tiles(n3, 9, "Match the vowel families.", ["こ", "き", "か", "く", "け"], kKana, vowelKana),
      tiles(n3, 10, "Arrange the K-row characters in chart order.", ["こ", "く", "か", "け", "き"], kKana),
    ],
    core: [1, 2, 3, 4, 5, 6, 7, 9],
  },
  {
    id: "first-k-words", title: "Your Japanese vocabulary grows", kind: "vocabulary", minutes: 9,
    outcome: "Read and use new words formed from the first ten hiragana.", introduces: [], introducesWords: ["かお", "こえ", "いけ", "えき", "あき", "ここ"],
    blocks: [
      note("Read with confidence", "With just ten hiragana characters, you can already read several real Japanese words. Some of these words usually appear with kanji. We'll read them in hiragana here."),
      wordCard("かお"), wordCard("こえ"), wordCard("いけ"), wordCard("えき"), wordCard("あき"), wordCard("ここ"),
      { kind: "word-scene", title: "Find the right label", text: "Imagine a walk to catch a train. You leave home, pass some still water in the park, and reach the place where you board.",
        places: [{ label: "いえ", meaning: "The place where you live" }, { label: "いけ", meaning: "The still water in the park" },
          { label: "えき", meaning: "The place where you catch a train" }] },
    ],
    items: [
      word(n4, 1, "えき", "japanese", ["いけ", "えき", "いえ"], "Which word means train station?"),
      word(n4, 2, "かお", "japanese", ["こえ", "かお", "あお"], "Which word means face?"),
      word(n4, 3, "こえ", "japanese", ["かお", "こえ", "ここ"], "Which word means voice?"),
      word(n4, 4, "いけ", "english", ["Station", "pond", "house"]),
      meaning(n4, 5, "あき"), meaning(n4, 6, "ここ", "What does ここ mean?"),
      produce(n4, 7, "かお", "Write the Japanese word for face."),
      produce(n4, 8, "えき", "Write the Japanese word for train station."),
      tiles(n4, 9, "Arrange the characters to form the word for voice.", ["え", "こ"], ["こ", "え"], undefined, ["こえ"]),
      read(n4, 10, "いけ", "いけ"), read(n4, 11, "あき", "あき"),
      tiles(n4, 12, "Match かお、こえ、いけ、えき to their meanings.", ["pond", "train station", "face", "voice"],
        ["face", "voice", "pond", "train station"], ["かお", "こえ", "いけ", "えき"], ["かお", "こえ", "いけ", "えき"]),
    ],
    core: [1, 2, 3, 4, 5, 6, 8, 10, 12],
  },
  {
    id: "understand-what-you-hear", title: "Understand what you hear", kind: "listening", minutes: 9,
    outcome: "Separate recognising a sound, understanding a word and transcribing it.", introduces: [], introducesWords: [],
    blocks: [
      note("Listen before reading", "First choose the sound you hear. Then listen for a word’s meaning or type its sounds, depending on the instruction."),
      speaking("かお"), speaking("こえ"), speaking("えき"),
    ],
    items: [
      q(n5, 1, "audio", "か", ["あ", "か", "こ"]), q(n5, 2, "audio", "け", ["え", "け", "き"]), q(n5, 3, "audio", "こ", ["お", "く", "こ"]),
      word(n5, 4, "えき", "audio", ["いけ", "えき", "いえ"]), word(n5, 5, "かお", "audio", ["あお", "かお", "こえ"]),
      word(n5, 6, "こえ", "audio", ["ここ", "かお", "こえ"]), meaning(n5, 7, "えき", undefined, true),
      meaning(n5, 8, "かお", undefined, true), meaning(n5, 9, "ここ", "What does this word mean?", true),
      dictation(n5, 10, "こえ"), dictation(n5, 11, "いけ"), dictation(n5, 12, "あき"), dictation(n5, 13, "えき"),
    ],
    core: [1, 2, 3, 4, 7, 8, 9, 10, 13],
  },
  {
    id: "first-ten-characters", title: "The first ten characters", kind: "application", minutes: 13,
    outcome: "Show what you can recognise, decode and write across both units.", introduces: [], introducesWords: [], blocks: [], core: [],
    items: [
      q(check, 1, "glyph", "か", ["あ", "こ", "か", "き"]), q(check, 2, "glyph", "き", ["い", "け", "き", "く"]),
      q(check, 3, "glyph", "く", ["う", "く", "こ", "か"]), q(check, 4, "glyph", "け", ["え", "き", "け", "こ"]),
      q(check, 5, "glyph", "こ", ["お", "こ", "か", "く"]),
      q(check, 6, "audio", "か", ["あ", "か", "こ", "き"]), q(check, 7, "audio", "き", ["い", "け", "き", "か"]),
      q(check, 8, "audio", "く", ["う", "く", "き", "こ"]), q(check, 9, "audio", "け", ["え", "き", "け", "か"]),
      q(check, 10, "audio", "こ", ["お", "こ", "く", "け"]),
      read(check, 11, "い", undefined, "Read い."), read(check, 12, "え", undefined, "Read え."),
      recall(check, 13, "う", false, "Write the hiragana for u."), recall(check, 14, "あ", false, "Write the hiragana for a."),
      q(check, 15, "audio", "お", ["お", "こ", "え", "う"]),
      read(check, 16, "あか", undefined, "Read あか."), read(check, 17, "きく", undefined, "Read きく."), read(check, 18, "けこ", undefined, "Read けこ."),
      meaning(check, 19, "こえ"), meaning(check, 20, "いけ"),
      word(check, 21, "あき", "japanese", ["あお", "あき", "あい"], "Which word means autumn?"),
      produce(check, 22, "ここ", "Write the Japanese word meaning here."),
      recall(check, 23, "け", false, "Write the hiragana for ke."), recall(check, 24, "こ", false, "Write the hiragana for ko."),
      dictation(check, 25, "かお"), dictation(check, 26, "えき"),
    ],
  },
];
