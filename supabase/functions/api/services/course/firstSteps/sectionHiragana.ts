import { part, row, type SectionAuthor } from "./sectionAuthor.ts";
import { basics } from "./sectionSounds.ts";
import type { FirstStepsUnit } from "./edition.ts";

const s = row("さしすせそ"), t = row("たちつてと"), n = row("なにぬねの"), h = row("はひふへほ");
const m = row("まみむめも"), y = row("やゆよ"), r = row("らりるれろ"), final = row("わをん");

export function unit3(a: SectionAuthor): FirstStepsUnit {
  const words = a.lexicon([
    ["すし", "寿司", "sushi"], ["いす", "椅子", "chair|a chair"], ["くつ", "靴", "shoes|shoe|a shoe"],
    ["つき", "月", "moon|the moon"], ["そと", "外", "outside|outdoors"], ["した", "下", "underneath|below"],
    ["たこ", "蛸", "octopus", undefined, "On a menu, たこ means octopus. In another context it can refer to a kite."],
    ["あした", "明日", "tomorrow"],
  ]);
  const taught = [...s, ...t];
  const readings = ["さち", "つき", "すし"].map(word => a.decode(word));
  const vocabulary = [
    a.wordPick("いす", ["くつ", "すし"]), a.wordPick("くつ", ["いす", "すし"]), a.wordPick("つき", ["そと", "した"], "Which word means moon in this unit?"),
    a.wordPick("そと", ["した", "うえ"]), a.wordPick("した", ["うえ", "そと"]), a.produce("あした", "Which word means tomorrow?"),
    a.meaning("すし", "What does すし mean?"), a.produce("いす"), a.produce("くつ"),
  ];
  const sound = row("しちつさた").map(glyph => a.hearKana(glyph, row("しちつさた")));
  const dictation = words.slice(0, 6).map(word => a.dictate(word));
  return { id: "s-and-t", title: "Discover the S and T Sounds", outcome: "Read the S and T rows and use them in familiar words.", nodes: [
    a.node(13, "meet-s-sounds", "Meet the S sounds", "kana", "Read さ、し、す、せ、そ.", [
      a.note("The S row", "This group mostly begins with an s sound. In the romanisation used here, し is written shi."),
      ...a.discoveries(s), ...["さし", "すせ", "せそ"].map(pair => a.cards("Compare the S sounds", row(pair), "Look at the two forms and listen to each one.")),
    ], a.families(s, "ABC"), { kana: s }),
    a.node(14, "meet-t-sounds", "Meet the T sounds", "kana", "Read た、ち、つ、て、と.", [
      a.note("The T row", "Several characters follow the t pattern. Listen carefully to ち (chi) and つ (tsu), including the opening ts in tsu."),
      ...a.discoveries(t), ...["たち", "ちつ", "てと"].map(pair => a.cards("Compare the T sounds", row(pair), "Look at each form and listen to the Japanese model.")),
    ], a.families(t, "ABC"), { kana: t }),
    a.node(15, "s-t-recall", "Recognise, compare and recall", "recognition", "Distinguish and recall the ten new hiragana.", [],
      [...a.families(taught, "D"), ...row("すてそ").map(glyph => a.decode(glyph, false, undefined, "Read " + glyph + ".")),
        ...readings, a.identify("た", row("かさ"), "Which character is read as ta: た、か、さ?")]),
    a.node(16, "s-t-vocabulary", "Read familiar Japanese words", "vocabulary", "Read eight everyday words and recall their meanings.", [
      ...a.wordCards(words), a.example("たこ", "Octopus on a food menu."),
    ], vocabulary, { words }),
    a.node(17, "s-t-listening", "Listen and type", "listening", "Listen for shi, chi and tsu in Japanese words.", [
      a.cards("Compare ち and つ", row("ちつ"), "If you write くち when you hear くつ, listen again for the final tsu in くつ."),
      a.example("ありがとう", "Thank you.", "A spoken expression to try"),
    ], [...sound, ...dictation, ...["いす", "くつ", "あした"].map(word => a.hearMeaning(word))]),
    a.node(18, "s-t-milestone", "S and T milestone", "checkpoint", "Show what you can recognise, read and recall.", [], [
      ...part("S and T recognition and recall", a.families(taught, "BD")),
      ...part("Earlier kana and decoding", [...a.families(row("あいかこ"), "B"), ...["せと", "たす", "こち"].map(word => a.decode(word))]),
      ...part("Vocabulary", [a.meaning("つき"), a.wordPick("そと", ["した", "うえ"])]),
      ...part("Listening and dictation", [...sound, ...dictation]),
    ]),
  ] };
}

export function unit4(a: SectionAuthor): FirstStepsUnit {
  const words = a.lexicon([
    ["ねこ", "猫", "cat|a cat"], ["いぬ", "犬", "dog|a dog"], ["はな", "花", "flower|a flower", undefined, "In a garden, はな can mean flower. 鼻, nose, is also read はな."],
    ["ひと", "人", "person|a person"], ["ふね", "船", "boat|ship|a boat|a ship"], ["ほし", "星", "star|a star"],
    ["なつ", "夏", "summer"], ["にく", "肉", "meat"], ["さかな", "魚", "fish"],
  ]);
  const taught = [...n, ...h];
  const contrasts = ["ぬねの", "ねぬな", "ほはへ"];
  const sound = row("なぬねふほ").map(glyph => a.hearKana(glyph, row("なぬねふほ")));
  const dictation = ["ねこ", "いぬ", "ひと", "ふね", "ほし", "さかな"].map(word => a.dictate(word));
  return { id: "n-and-h", title: "Discover the N and H Sounds", outcome: "Read thirty basic hiragana and use N and H sounds in familiar words.", nodes: [
    a.node(19, "meet-n-sounds", "Meet the N family", "kana", "Read な、に、ぬ、ね、の.", [
      ...a.discoveries(n), a.cards("Compare the loops", row("ぬねの"), "Notice where each stroke turns and whether the form ends in a loop."),
    ], a.families(n, "ABC"), { kana: n }),
    a.node(20, "meet-h-sounds", "Meet the H family", "kana", "Read は、ひ、ふ、へ、ほ.", [
      a.note("The H row", "ふ is romanised fu. Listen for the softer Japanese sound made with the lips. This lesson uses the chart readings ha and he for は and へ."),
      ...a.discoveries(h), a.cards("Compare は and ほ", row("はほ"), "Look for the extra horizontal stroke in ほ."),
    ], a.families(h, "ABC"), { kana: h }),
    a.node(21, "n-h-compare", "Look carefully", "recognition", "Distinguish similar shapes and recall the N and H rows.", [], [
      ...contrasts.map(pair => { const [target, ...rest] = row(pair); return a.identify(target, rest); }),
      ...row("ふひ").map(glyph => a.decode(glyph, false, undefined, "Read " + glyph + ".")),
      ...a.families(taught, "D"), ...["はな", "ねこ"].map(word => a.decode(word)),
    ]),
    a.node(22, "n-h-vocabulary", "People, animals and nature", "vocabulary", "Use kana to read and identify nine familiar words.", [
      ...a.wordCards(words), a.example("はな", "A flower growing in a garden.", "Garden scene"),
    ], [
      a.wordPick("ねこ", ["いぬ", "さかな"]), a.wordPick("いぬ", ["ねこ", "ひと"]), a.produce("ひと", "What is the Japanese word for a person?"),
      a.wordPick("ほし", ["ふね", "はな"]), a.meaning("なつ", "Which season is なつ?"), a.produce("さかな"), a.produce("にく"),
      a.picturedWord("はな", ["ほし", "ふね"], "flower"), a.wordPick("ふね", ["ほし", "いぬ"]),
    ], { words }),
    a.node(23, "n-h-listening", "Listen to familiar words", "listening", "Recognise N and H sounds and transcribe everyday words.", [],
      [...sound, ...dictation, ...["ねこ", "いぬ", "にく"].map(word => a.hearMeaning(word))]),
    a.node(24, "n-h-milestone", "N and H milestone", "checkpoint", "Recall the two new rows and decode unfamiliar sound sequences.", [], [
      ...part("N and H recognition and recall", a.families(taught, "BD")),
      ...part("Decoding and vocabulary", [...["なへ", "ひぬ", "ほね"].map(word => a.decode(word)), a.meaning("さかな"), a.produce("ふね")]),
      ...part("Listening and dictation", [...sound, ...dictation]),
    ]),
  ] };
}

export function unit5(a: SectionAuthor): FirstStepsUnit {
  const words = a.lexicon([
    ["やま", "山", "mountain|a mountain"], ["ゆき", "雪", "snow"], ["ゆめ", "夢", "dream|a dream"], ["みみ", "耳", "ear|ears"],
    ["もも", "桃", "peach|a peach", undefined, "In this lesson's fruit context, もも means peach."], ["やさい", "野菜", "vegetables|vegetable"],
    ["うみ", "海", "sea|ocean|the sea|the ocean"], ["まち", "町", "town|a town"], ["みせ", "店", "shop|store|a shop|a store"], ["よこ", "横", "side|beside"],
  ]);
  const sound = row("めぬむすやゆよ").map(glyph => a.hearKana(glyph, row("めぬむすやゆよ")));
  const dictation = ["やま", "ゆき", "ゆめ", "みみ", "やさい", "うみ", "みせ"].map(word => a.dictate(word));
  return { id: "m-and-y", title: "Expand Your Japanese Vocabulary", outcome: "Read the M and Y rows and recognise words for the world around you.", nodes: [
    a.node(25, "meet-m-sounds", "Meet the M sounds", "kana", "Read and recognise ま、み、む、め、も.", [
      ...a.discoveries(m), a.cards("Compare め and ぬ", row("めぬ"), "Trace the final loop in ぬ."), a.cards("Compare む and す", row("むす"), "Follow the finishing strokes."),
    ], a.families(m, "ABC"), { kana: m }),
    a.node(26, "meet-y-sounds", "Meet the Y sounds", "kana", "Read and recognise や、ゆ、よ.", [
      a.note("Three Y sounds", "The modern Y row has や (ya), ゆ (yu), and よ (yo)."), ...a.discoveries(y),
    ], a.families(y, "ABC"), { kana: y }),
    a.node(27, "m-y-compare", "Remember the differences", "recognition", "Recognise similar shapes and type the new kana from memory.", [], [
      a.identify("め", row("ぬね")), a.identify("む", row("すも")), ...a.families([...m, ...y], "D"),
      ...row("みま").map(glyph => a.decode(glyph, false, undefined, "Read " + glyph + ".")), ...["みみ", "やま", "ゆめ"].map(word => a.decode(word)),
    ]),
    a.node(28, "m-y-vocabulary", "Read the world around you", "vocabulary", "Read ten words for places, nature and everyday things.", [
      ...a.wordCards(words), a.example("やま", "A mountain rising above the trees.", "Mountain scene"),
    ], [
      a.picturedWord("やま", ["うみ", "まち"], "mountain"),
      a.wordPick("ゆき", ["ゆめ", "やま"]), a.wordPick("ゆめ", ["ゆき", "やま"]), a.produce("やさい"), a.meaning("うみ", "What does うみ mean?"),
      a.wordPick("みせ", ["まち", "うみ"]), a.picturedWord("もも", ["やさい", "ゆき"], "peach", "Choose the label for the fruit shown."),
      a.picturedWord("みみ", ["よこ", "やま"], "ear"),
    ], { words }),
    a.node(29, "m-y-listening", "Listening and vocabulary recall", "listening", "Transcribe newly learned words and recall their meanings.", [],
      [...sound, ...dictation, ...["やま", "うみ", "みせ", "やさい"].map(word => a.hearMeaning(word))]),
    a.node(30, "m-y-milestone", "M and Y milestone", "checkpoint", "Demonstrate recognition, recall and decoding of the M and Y rows.", [], [
      ...part("M and Y recognition and recall", a.families([...m, ...y], "BD")),
      ...part("Shape contrasts and decoding", [a.identify("め", row("ぬね")), a.identify("む", row("すも")), ...["まゆ", "ゆめ", "よむ"].map(word => a.decode(word))]),
      ...part("Vocabulary", [a.meaning("うみ"), a.produce("やさい")]), ...part("Listening and dictation", [...sound, ...dictation]),
    ]),
  ] };
}

export function unit6(a: SectionAuthor): FirstStepsUnit {
  const words = a.lexicon([
    ["そら", "空", "sky|the sky"], ["さる", "猿", "monkey|a monkey"], ["とり", "鳥", "bird|a bird"], ["くるま", "車", "car|a car"],
    ["ほん", "本", "book|a book"], ["わたし", "私", "I|me"], ["かわ", "川", "river|a river", undefined, "Here かわ is a river. The same sound can have other meanings with other spellings."],
    ["ふゆ", "冬", "winter"], ["よる", "夜", "night|evening"], ["てんき", "天気", "weather|the weather"],
  ]);
  const taught = [...r, ...final];
  const decoding = ["そら", "ほん", "くるま", "とり", "よる"];
  const sound = ["ら", "れ", "わ", "ん", "ね", "る", "ふ", "つ", "し", "お"].map(glyph => a.hearKana(glyph, row("られわんねるふつしお")));
  return { id: "basic-hiragana", title: "Complete Basic Hiragana", outcome: "Recognise and independently recall the 46 modern basic hiragana.", placement: true, nodes: [
    a.node(31, "japanese-r", "The Japanese R sounds", "kana", "Read ら、り、る、れ、ろ.", [
      a.note("A quick tongue tap", "The Japanese R sound often uses a brief tap of the tongue behind the upper teeth. Listen to the Japanese model."),
      ...a.discoveries(r), a.cards("Compare る and ろ", row("るろ"), "Look for the small loop at the end of る."),
    ], a.families(r, "ABC"), { kana: r }),
    a.node(32, "final-hiragana", "The final hiragana characters", "kana", "Recognise わ、を、ん and learn how を and ん are used.", [
      ...a.discoveries(final, { "を": "Modern Japanese usually pronounces this object particle as o. Charts sometimes label it wo to identify the spelling.",
        "ん": "This nasal kana takes one rhythmic unit. Its sound changes a little with the following sound." }),
      a.cards("Compare れ, わ and ね", row("れわね"), "Notice where the right-hand stroke curves or loops."),
    ], a.families(final, "ABC"), { kana: final }),
    a.node(33, "full-hiragana-chart", "The full hiragana chart", "recognition", "Compare forms across all 46 modern hiragana.", [
      ...["あいうえお", "かきくけこ", "さしすせそ", "たちつてと", "なにぬねの", "はひふへほ", "まみむめも", "やゆよ", "らりるれろ", "わをん"]
        .map(group => a.cards("Basic hiragana", row(group), "Read the row and compare each character.")),
    ], [
      a.identify("れ", row("わね")), a.identify("ろ", row("るら")), a.identify("わ", row("れね")),
      ...row("りるん").map(glyph => a.decode(glyph, false, undefined, "Read " + glyph + ".")), ...a.families(taught, "D"),
      ...["ほん", "くるま"].map(word => a.decode(word)),
    ]),
    a.node(34, "full-hiragana-vocabulary", "Your expanding vocabulary", "vocabulary", "Read ten more Japanese words in context.", a.wordCards(words), [
      a.wordPick("そら", ["かわ", "うみ"]), a.wordPick("とり", ["さる", "ねこ"]), a.wordPick("さる", ["とり", "ねこ"]),
      a.produce("ほん"), a.produce("くるま"), a.meaning("ふゆ", "What does ふゆ mean?"), a.meaning("よる", "What does よる mean?"),
      a.wordPick("てんき", ["ふゆ", "よる"]), a.picturedWord("かわ", ["そら", "うみ"], "river"),
    ], { words }),
    a.node(35, "hiragana-without-romaji", "Read without romaji", "reading", "Read whole words without a Latin reading guide.", [],
      [...decoding.map(word => a.meaning(word)), ...decoding.map(word => a.decode(word, true)), ...["くるま", "とり", "ほん"].map(word => a.dictate(word))]),
    a.node(36, "basic-hiragana-checkpoint", "Basic hiragana checkpoint", "checkpoint", "Show written coverage across the full modern hiragana chart.", [], [
      ...part("Basic hiragana recognition", a.families(basics, "B")), ...part("Independent hiragana recall", a.families(basics, "D")),
      ...part("Word decoding and comprehension", [...decoding.map(word => a.decode(word, true)), a.meaning("ほん"), a.produce("くるま")]),
      ...part("Listening and dictation", [...sound, ...["くるま", "とり", "ほん"].map(word => a.dictate(word))]),
    ], { minutes: 35 }),
  ] };
}
