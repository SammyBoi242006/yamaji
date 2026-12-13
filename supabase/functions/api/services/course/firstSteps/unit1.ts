import { compare, dictation, discover, kanaChoice as q, kanaRecall as recall, latinRead as read, note, pronunciation,
  speaking, tiles, vowelKana, wordCard, wordChoice as word, wordMeaning as meaning, wordProduction as produce, type FirstStepsLesson } from "./content.ts";

const [n1, n2, n3, n4, n5, check] = ["U1N1", "U1N2", "U1N3", "U1N4", "U1N5", "U1C"];
const initial = [
  q(n1, 1, "glyph", "あ", ["い", "あ", "う"]), q(n1, 2, "glyph", "い", ["う", "あ", "い"]), q(n1, 3, "glyph", "う", ["あ", "う", "い"]),
  q(n1, 4, "reading", "あ", ["i", "u", "a"]), q(n1, 5, "reading", "い", ["a", "i", "u"]), q(n1, 6, "reading", "う", ["u", "i", "a"]),
  q(n1, 7, "audio", "い", ["あ", "う", "い"]), q(n1, 8, "audio", "あ", ["う", "い", "あ"]), q(n1, 9, "audio", "う", ["い", "う", "あ"]),
];

export const unit1: FirstStepsLesson[] = [
  {
    id: "first-three-sounds", title: "Your first three sounds", kind: "writing", minutes: 6,
    outcome: "Recognise あ, い and う and connect each character with its sound.", introduces: ["あ", "い", "う"], introducesWords: [],
    blocks: [
      note("Welcome to Japanese", "Japanese uses several writing systems. We'll begin with hiragana, a writing system that represents Japanese sounds. By combining a few characters, you'll soon be able to read real Japanese words."),
      discover("あ", "Open your mouth naturally and make a short ‘ah’ sound. Listen to the Japanese pronunciation and repeat it."),
      discover("い", "This sound is similar to the vowel in the English word ‘see’. Keep it short and clear."),
      discover("う", "This sound is roughly similar to ‘oo’, but Japanese usually uses less lip rounding. Listen carefully to the model."),
      compare("Compare the three sounds", ["あ", "い", "う"], "Play each sound separately and listen for the difference."),
    ],
    items: initial, core: [1, 2, 3, 7, 8, 9],
  },
  {
    id: "vowel-family", title: "Complete the vowel family", kind: "writing", minutes: 6,
    outcome: "Recognise え and お and review the five basic vowel sounds.", introduces: ["え", "お"], introducesWords: [],
    before: [initial[1], initial[5]],
    blocks: [
      discover("え", "This sound is approximately like the vowel in ‘bed’. Listen to the Japanese sound rather than relying entirely on the English comparison."),
      discover("お", "This is a short, steady ‘o’ sound. Avoid adding the extra glide often heard at the end of the English word ‘go’."),
      compare("Meet the vowel family", vowelKana, "These five sounds form the foundation of many Japanese character groups. You'll see them again when we add consonants."),
    ],
    items: [
      q(n2, 1, "glyph", "え", ["お", "え", "あ"]), q(n2, 2, "glyph", "お", ["え", "う", "お"]),
      q(n2, 3, "reading", "え", ["o", "a", "e"]), q(n2, 4, "reading", "お", ["u", "o", "e"]),
      q(n2, 5, "glyph", "あ", ["お", "あ", "え", "い"]),
      q(n2, 6, "audio", "お", ["あ", "え", "お", "う"]), q(n2, 7, "audio", "え", ["お", "い", "う", "え"]),
      tiles(n2, 8, "Match all five characters with their readings.", ["o", "i", "a", "u", "e"], ["a", "i", "u", "e", "o"], vowelKana),
    ],
    core: [1, 2, 5, 6, 7, 8],
  },
  {
    id: "remember-vowels", title: "Recognise and remember", kind: "application", minutes: 7,
    outcome: "Retrieve the five hiragana vowels and read without a chart.", introduces: [], introducesWords: [],
    blocks: [
      note("Hide the reading", "You've met all five characters. Let's see which ones you remember without the reading underneath."),
      note("How to type hiragana", "Use your device’s Japanese keyboard to type kana. You can also choose Kana keys or use the romaji converter for practice. These supports are recorded as assistance. When a question asks for Latin letters, use your regular keyboard."),
    ],
    items: [
      recall(n3, 1, "あ", true), recall(n3, 2, "え", true), recall(n3, 3, "い", true), recall(n3, 4, "お", true), recall(n3, 5, "う", true),
      read(n3, 6, "い", undefined, "Type the reading of い."), read(n3, 7, "お", undefined, "Type the reading of お."),
      q(n3, 8, "glyph", "え", ["う", "え", "お", "あ"], "Select the character that represents e."),
      tiles(n3, 9, "Arrange the characters in vowel-chart order.", ["お", "う", "あ", "え", "い"], vowelKana),
    ],
    core: [1, 2, 3, 4, 5, 6, 7, 9],
  },
  {
    id: "first-vowel-words", title: "Read your first words", kind: "vocabulary", minutes: 9,
    outcome: "Read, understand and retrieve the first words written with vowels.", introduces: [], introducesWords: ["あい", "いえ", "うえ", "え", "あお"],
    blocks: [
      { kind: "sound-comparison", title: "Combining sounds", focus: "Each character contributes a sound. Read them in order to make a word. We use hiragana here. Some words usually appear with kanji in everyday writing.",
        cards: [{ text: "あ", reading: "a", audio: pronunciation("あ") }, { text: "い", reading: "i", audio: pronunciation("い") },
          { text: "あい", reading: "ai", audio: pronunciation("あい") }] },
      wordCard("あい"), wordCard("いえ"), wordCard("うえ"), wordCard("え"), wordCard("あお"),
    ],
    items: [
      word(n4, 1, "いえ", "japanese", ["あい", "いえ", "うえ"], "Which word means house or home in this unit?"),
      word(n4, 2, "あお", "japanese", ["あお", "あい", "え"], "Which word refers to the colour blue?"),
      word(n4, 3, "あい", "english", ["Love", "blue", "picture"]),
      word(n4, 4, "うえ", "english", ["Above", "home", "love"]),
      read(n4, 5, "いえ", "いえ", "Type the reading of いえ using Latin letters."),
      read(n4, 6, "あお", "あお", "Type the reading of あお using Latin letters."),
      produce(n4, 7, "いえ", "Write the Japanese word for house or home."),
      produce(n4, 8, "あお", "Write the Japanese word for blue that you learned."),
      meaning(n4, 9, "え", "Type the English meaning of え as taught in this unit."),
      tiles(n4, 10, "Arrange the characters to form the word for love.", ["い", "あ"], ["あ", "い"], undefined, ["あい"]),
    ],
    core: [1, 2, 3, 4, 5, 7, 9, 10],
  },
  {
    id: "listen-type-repeat", title: "Listen, type and repeat", kind: "listening", minutes: 9,
    outcome: "Distinguish heard vowels and short words, then transcribe them.", introduces: [], introducesWords: [],
    blocks: [
      note("Listen without the characters", "Now you'll hear Japanese without seeing the characters. Try to recognise the sounds first, then reproduce them."),
      speaking("あい"), speaking("いえ"), speaking("あお"),
    ],
    items: [
      q(n5, 1, "audio", "え", ["あ", "え", "お"]), q(n5, 2, "audio", "う", ["い", "う", "お"]),
      word(n5, 3, "いえ", "audio", ["うえ", "あい", "いえ"]), word(n5, 4, "あお", "audio", ["あい", "あお", "いえ"]),
      dictation(n5, 5, "お", "kana"), dictation(n5, 6, "い", "kana"), dictation(n5, 7, "あい"),
      dictation(n5, 8, "うえ"), dictation(n5, 9, "いえ"), dictation(n5, 10, "あお"),
    ],
    core: [1, 2, 3, 5, 6, 9, 10],
  },
  {
    id: "first-milestone", title: "First milestone", kind: "application", minutes: 10,
    outcome: "Show what you can recognise, read and write with the first five vowels.", introduces: [], introducesWords: [], blocks: [], core: [],
    items: [
      q(check, 1, "glyph", "あ", ["え", "お", "あ", "う"]), q(check, 2, "glyph", "え", ["い", "う", "え", "お"]),
      q(check, 3, "glyph", "う", ["あ", "う", "お", "い"]), q(check, 4, "glyph", "お", ["お", "え", "い", "あ"]),
      q(check, 5, "glyph", "い", ["う", "え", "い", "あ"]),
      q(check, 6, "audio", "あ", ["お", "い", "あ", "え"]), q(check, 7, "audio", "い", ["い", "う", "え", "お"]),
      q(check, 8, "audio", "う", ["あ", "え", "う", "い"]), q(check, 9, "audio", "え", ["お", "う", "あ", "え"]),
      q(check, 10, "audio", "お", ["え", "あ", "お", "い"]),
      read(check, 11, "あえ"), read(check, 12, "おい"), meaning(check, 13, "いえ"),
      word(check, 14, "え", "japanese", ["あい", "え", "あお"], "Which word means picture?"),
      recall(check, 15, "え", false, "Write the hiragana for e."), recall(check, 16, "お", false, "Write the hiragana for o."),
      dictation(check, 17, "あお"),
    ],
  },
];
