import { part, row, type SectionAuthor } from "./sectionAuthor.ts";
import { basics, combinations, modified } from "./sectionSounds.ts";
import type { FirstStepsUnit } from "./edition.ts";

const modifiedRows = ["がぎぐげご", "ざじずぜぞ", "だぢづでど", "ばびぶべぼ", "ぱぴぷぺぽ"].map(row);
const originalRows = ["かきくけこ", "さしすせそ", "たちつてと", "はひふへほ", "はひふへほ"].map(row);
const marks = ["dakuten", "dakuten", "dakuten", "dakuten", "handakuten"];

export function unit7(a: SectionAuthor): FirstStepsUnit {
  const words = a.lexicon([
    ["かぎ", "鍵", "key|a key"], ["みず", "水", "water"], ["でんわ", "電話", "telephone|phone|a phone"],
    ["ぶた", "豚", "pig|a pig"], ["りんご", "林檎", "apple|an apple"], ["かぜ", "風", "wind|the wind", undefined, "In this weather context, かぜ means wind."],
    ["かばん", "鞄", "bag|a bag"], ["えんぴつ", "鉛筆", "pencil|a pencil"], ["さんぽ", "散歩", "walk|stroll|a walk|a stroll"],
  ]);
  const transforms = modifiedRows.map((group, i) => group.map((glyph, j) => a.recall(glyph, "Add " + marks[i] + " to " + originalRows[i][j] + ".")));
  const contrasts = ["かが", "きぎ", "さざ", "しじ", "ただ", "てで", "はばぱ", "ひびぴ", "ふぶぷ", "へべぺ", "ほぼぽ"];
  const dictation = ["みず", "かぎ", "りんご", "かばん", "さんぽ"].map(word => a.dictate(word));
  return { id: "modified-hiragana", title: "Change the Sound", outcome: "Read and write all 25 hiragana forms with dakuten or handakuten.", placement: true, nodes: [
    a.node(37, "meet-dakuten", "Meet dakuten", "kana", "Use dakuten to change the K and S rows.", [
      a.note("Two short strokes", "Dakuten adds two short strokes at the upper right. Here it changes the K row to G and the S row to Z, with じ written ji."),
      ...a.discoveries(modified.slice(0, 10)), ...contrasts.slice(0, 4).map(pair => a.cards("Without and with dakuten", row(pair), "Compare the unmarked and marked forms.")),
    ], [...a.families(modified.slice(0, 10), "ABC"), ...transforms.slice(0, 2).flat()], { kana: modified.slice(0, 10) }),
    a.node(38, "d-and-b-sounds", "The D and B families", "kana", "Recognise the D and B forms, including ぢ and づ in writing.", [
      a.note("Spelling and sound", "Place dakuten on ち to write ぢ and on つ to write づ. Standard modern Japanese generally shares their sounds with じ and ず. Use the written word to decide the spelling."),
      ...a.discoveries(modified.slice(10, 20)), ...contrasts.slice(4, 6).map(pair => a.cards("Without and with dakuten", row(pair), "Read the two forms.")),
    ], [...a.families(modified.slice(10, 20), "ABC"), ...transforms.slice(2, 4).flat()], { kana: modified.slice(10, 20) }),
    a.node(39, "meet-handakuten", "Meet handakuten", "kana", "Use the small circle to write the P row.", [
      a.note("A small circle", "Handakuten changes forms in the H row to P sounds. The same base form becomes a B sound with dakuten."),
      ...a.discoveries(modifiedRows[4]), ...contrasts.slice(6).map(pair => a.cards("H, B and P", row(pair), "Find the form with a circle.")),
    ], [...a.families(modifiedRows[4], "ABC"), ...transforms[4]], { kana: modifiedRows[4] }),
    a.node(40, "modified-hiragana-words", "New sounds, new vocabulary", "vocabulary", "Read and recall nine common words with marked kana.", a.wordCards(words), [
      a.wordPick("かぎ", ["かばん", "かぜ"]), a.produce("みず"), a.wordPick("でんわ", ["かばん", "かぎ"]), a.meaning("りんご", "What does りんご mean?"),
      a.wordPick("ぶた", ["ねこ", "いぬ"]), a.produce("えんぴつ", "Type the Japanese word for pencil."),
      a.wordPick("かばん", ["かぎ", "えんぴつ"]), a.wordPick("さんぽ", ["かぜ", "でんわ"], "Which word describes taking a stroll?"),
    ], { words }),
    a.node(41, "transform-hiragana", "Distinguish the sounds", "recognition", "Add and remove each sound mark and listen to its effect.", [
      ...contrasts.map(pair => a.cards("Compare marked and unmarked forms", row(pair), "Read and listen to the Japanese models.")),
    ], [
      transforms[0][0], transforms[1][1], transforms[2][1], transforms[2][2], transforms[4][0], transforms[4][2],
      a.recall("て", "Remove dakuten from で."), a.recall("へ", "Remove handakuten from ぺ."), ...dictation,
      ...contrasts.flatMap(sequence => row(sequence).map(glyph => a.hearKana(glyph, row(sequence)))),
    ]),
    a.node(42, "modified-hiragana-milestone", "Modified sounds milestone", "checkpoint", "Demonstrate written coverage of all 25 modified forms.", [], [
      ...part("Written recognition", a.families(modified, "B")),
      ...part("Written transformation and recall", transforms.flat()),
      ...part("Vocabulary", [a.meaning("みず"), a.produce("かばん")]),
      ...part("Listening and dictation", [...a.families(modified, "C"), ...dictation]),
    ], { minutes: 25 }),
  ] };
}

export function unit8(a: SectionAuthor): FirstStepsUnit {
  const words = a.lexicon([
    ["きゃく", "客", "customer|guest|a customer|a guest"], ["しゃしん", "写真", "photograph|photo|picture|a photograph|a photo"],
    ["おちゃ", "お茶", "tea|green tea"], ["しゅみ", "趣味", "hobby|a hobby"], ["ひゃく", "百", "one hundred|100|a hundred"],
    ["じゃま", "邪魔", "obstruction|being in the way"],
  ]);
  const [first, second, third, fourth] = [combinations.slice(0, 3), combinations.slice(3, 6), combinations.slice(6, 9), combinations.slice(9)];
  const all = combinations.flat();
  const size = ["きゃ", "きや"].map(text => a.example(text, text === "きゃ" ? "One rhythmic unit." : "Two rhythmic units.", "Compare kana size"));
  const forms = [
    a.writtenChoice("きゃ", ["きや", "きゅ"], "Which represents kya: きゃ、きや、きゅ?", "きゃ combines き and small ゃ in one rhythmic unit."),
    a.writtenChoice("しゅ", ["しょ", "しゆ"], "Which represents shu: しゅ、しょ、しゆ?", "Small ゅ combines with し to make shu."),
    a.writtenChoice("きゃく", ["きやく"], "Which contains a contracted sound: きゃく or きやく?", "きゃ uses a small ゃ. き and full-sized や take separate units."),
  ];
  const groups = (lists: string[][], focus: string) => lists.map(glyphs => a.cards("Build a contracted sound", glyphs, focus));
  return { id: "contracted-hiragana", title: "Combine Japanese Sounds", outcome: "Read all 33 contracted hiragana sounds and recognise small kana.", nodes: [
    a.node(43, "k-s-t-combinations", "K, S and T combinations", "kana", "Read kya, sha and cha combinations.", [
      a.note("Small ゃ, ゅ and ょ", "A small kana combines with an eligible base. The combination takes one rhythmic unit. A full-sized や, ゆ or よ begins a separate unit."),
      ...groups(first, "Say each combination as one unit."), ...size,
    ], first.flatMap(group => a.families(group)), { kana: [...row("ゃゅょ"), ...first.flat()] }),
    a.node(44, "n-h-m-combinations", "N, H and M combinations", "kana", "Read nine contracted forms built from に, ひ and み.", [
      ...groups(second, "Notice the base kana, then the small kana and its vowel."),
    ], second.flatMap(group => a.families(group)), { kana: second.flat() }),
    a.node(45, "r-g-j-combinations", "R, G and J combinations", "kana", "Read nine contracted forms built from り, ぎ and じ.", [
      a.note("Reading guide", "This course uses ja, ju and jo for じゃ, じゅ and じょ."), ...groups(third, "Sound out each pair as one unit."),
    ], third.flatMap(group => a.families(group)), { kana: third.flat() }),
    a.node(46, "b-p-combinations", "B and P combinations", "kana", "Keep dakuten and handakuten distinct in contracted forms.", [
      ...groups(fourth, "Look for the two strokes on び and the small circle on ぴ."),
      ...fourth[0].map((glyph, i) => a.cards("Compare B and P", [glyph, fourth[1][i]], "Keep the vowel the same and change the first sound.")),
    ], a.families(fourth.flat()), { kana: fourth.flat() }),
    a.node(47, "contracted-hiragana-words", "Read combined sounds in real words", "vocabulary", "Read six words and count contracted sounds as one rhythmic unit.", [
      ...a.wordCards(words), a.note("Count the units", "きゃ and く give きゃく two rhythmic units. With full-sized や, き・や・く has three."),
    ], [
      forms[0], forms[1], a.recall("ちょ"), a.decode("しゃしん", true), a.wordPick("しゃしん", ["しゅみ", "おちゃ"]), a.produce("しゅみ"),
      a.meaning("ひゃく", "What does ひゃく mean?"), a.wordPick("おちゃ", ["しゅみ", "しゃしん"]), a.beats("きゃく"), forms[2],
    ], { words }),
    a.node(48, "contracted-hiragana-milestone", "Combined sounds milestone", "checkpoint", "Show coverage of eleven contracted-sound families.", [], [
      ...part("Contracted form recognition", a.families(all, "B")),
      ...part("Independent recall and kana size", [...combinations.map(group => a.recall(group[0])), ...forms]),
      ...part("Word comprehension and rhythm", [a.meaning("おちゃ"), a.produce("しゅみ"), a.beats("きゃく")]),
      ...part("Reviewed listening", a.families(all, "C")),
    ], { minutes: 25 }),
  ] };
}

const timingPairs = [["きて", "きって"], ["おばさん", "おばあさん"], ["おじさん", "おじいさん"], ["きよ", "きょ"], ["さか", "さっか"]];

export function unit9(a: SectionAuthor): FirstStepsUnit {
  const pause = a.lexicon([
    ["きって", "切手", "postage stamp|stamp|a stamp"], ["きっぷ", "切符", "ticket|a ticket"], ["がっき", "楽器", "musical instrument|instrument"],
    ["ざっし", "雑誌", "magazine|a magazine"], ["ちょっと", "ちょっと", "a little|a moment", undefined, "The meaning depends on the situation."],
  ]);
  const duration = a.lexicon([
    ["おばさん", "叔母さん", "aunt|an aunt", undefined, "Here the speaker is talking about a relative. In other situations the word can refer to a middle-aged woman."],
    ["おばあさん", "おばあさん", "grandmother|grandma|a grandmother", undefined, "The speaker is talking about their grandmother."],
    ["おじさん", "叔父さん", "uncle|an uncle", undefined, "Here the speaker is talking about a relative. In other situations the word can refer to a middle-aged man."],
    ["おじいさん", "おじいさん", "grandfather|grandpa|a grandfather"], ["おおきい", "大きい", "big|large"], ["くうき", "空気", "air"],
  ]);
  const spellings = a.lexicon([
    ["おかあさん", "お母さん", "mother|mom|mum"], ["おとうさん", "お父さん", "father|dad"], ["せんせい", "先生", "teacher|a teacher"],
    ["えいが", "映画", "film|movie|a film|a movie"], ["きょう", "今日", "today"], ["りょこう", "旅行", "travel|trip|a trip"], ["がっこう", "学校", "school|a school"],
  ]);
  const beats = ["ねこ", "ほん", "きゃく", "きって", "がっこう", "おばあさん", "りょこう"];
  const exactListening = timingPairs.flatMap(([first, second]) => [a.soundContrast(first, second), a.soundContrast(second, first)]);
  const dictation = ["きっぷ", "がっこう", "せんせい", "きょう", "おとうさん", "りょこう"].map(word => a.dictate(word));
  const small = a.writtenChoice("きって", ["きて"], "Which word contains small っ: きて or きって?", "The small っ gives the following t its doubled timing.", "っ");
  return { id: "hiragana-timing", title: "Master Japanese Sound Timing", outcome: "Read and preserve contracted sounds, small っ and long vowels.", nodes: [
    a.node(49, "small-hiragana-tsu", "The small っ", "kana", "Recognise small っ and preserve the following consonant timing.", [
      a.note("One timing unit", "Small っ marks the doubled consonant that follows it. In きって, there is a brief hold before the second t sound."),
      ...a.wordCards(pause),
    ], [small, a.wordPick("きって", ["きっぷ", "ざっし"]), a.produce("きっぷ"), a.wordPick("ざっし", ["きって", "がっき"]),
      a.soundContrast("きって", "きて"), a.decode("がっき", true, "gakki", "Read がっき using Latin letters.")], { kana: ["っ"], words: pause }),
    a.node(50, "hiragana-long-vowels", "Long vowels", "reading", "Identify longer vowels in family words and everyday vocabulary.", [
      a.note("Vowel length carries meaning", "Holding a vowel longer can change the identity of a Japanese word."),
      ...a.wordCards(duration),
    ], [
      ...duration.slice(0, 4).map((word, i) => a.wordPick(word, duration.slice(0, 4).filter(value => value !== word),
        "Talking about family, which word means " + ["aunt", "grandmother", "uncle", "grandfather"][i] + "?")),
      ...exactListening.slice(2, 6), a.meaning("おおきい"), a.meaning("くうき"),
    ], { words: duration }),
    a.node(51, "hiragana-long-vowel-spellings", "Common long-vowel spellings", "reading", "Read common long-vowel spellings and preserve them in kana.", [
      a.note("Spelling and sound", "Long a, i and u often use あ, い and う. In many words えい sounds like a long e and おう sounds like a long o. Some words use ええ or おお. Listen to the word and learn its spelling."),
      ...a.wordCards(spellings),
    ], [...spellings.map(word => a.decode(word, true)), a.produce("がっこう"), a.produce("えいが"), a.meaning("きょう")], { words: spellings }),
    a.node(52, "japanese-mora", "Understand Japanese rhythm", "reading", "Count mora in words with ん, contractions, small っ and long vowels.", [
      a.note("Try tapping the units", "Tap once for each unit shown below. Natural speech varies in duration. Tapping helps you notice the pattern."),
      { kind: "table", title: "Rhythmic units", headers: ["Word", "Breakdown", "Mora"], rows: [
        ["ねこ", "ね・こ", "2"], ["ほん", "ほ・ん", "2"], ["きゃく", "きゃ・く", "2"], ["きって", "き・っ・て", "3"],
        ["がっこう", "が・っ・こ・う", "4"], ["おばあさん", "お・ば・あ・さ・ん", "5"], ["りょこう", "りょ・こ・う", "3"],
      ] },
    ], beats.map(word => a.beats(word))),
    a.node(53, "hiragana-timing-listening", "Listen for meaningful differences", "listening", "Hear timing changes and transcribe familiar words.", [], [...exactListening, ...dictation]),
    a.node(54, "hiragana-reading-checkpoint", "Hiragana pronunciation and reading checkpoint", "checkpoint", "Apply the full hiragana foundation before moving into katakana.", [], [
      ...part("Basic, modified and contracted forms", [...a.families([...basics.filter((_, i) => i % 7 === 0), ...modified.filter((_, i) => i % 5 === 0), ...combinations.map(group => group[1])], "B")]),
      ...part("Independent spelling and reading", [small, a.produce("がっこう"), a.decode("りょこう", true), a.decode("がっこう", true)]),
      ...part("Rhythm and comprehension", [a.beats("きって"), a.beats("おばあさん"), a.meaning("えいが"), a.meaning("せんせい")]),
      ...part("Reviewed timing and dictation", [...exactListening, ...dictation]),
    ], { minutes: 25 }),
  ] };
}
