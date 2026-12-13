import { kata, part, row, type SectionAuthor } from "./sectionAuthor.ts";
import { basics, combinations, extensions, modified } from "./sectionSounds.ts";
import type { FirstStepsUnit } from "./edition.ts";

const basic = kata(basics), marked = kata(modified), contracted = combinations.map(kata);
const first = basic.slice(0, 20), middle = basic.slice(20, 38), last = basic.slice(38);
const shapePairs = ["シツ", "ソン", "クケ", "ヌス", "ワウ"].map(row);
const shapeNotes = [
  "In standard handwriting, シ's short strokes sit down the left side and the long stroke rises. ツ's short strokes start higher and its long stroke descends.",
  "In standard handwriting, ン's short stroke sits to the left and the long stroke rises. ソ begins higher and its long stroke descends.",
  "Compare the beginning of ク with the additional stroke in ケ.",
  "In handwritten ヌ, the final short stroke crosses the longer stroke. Compare how ス changes direction.",
  "Look for the short stroke above ウ. ワ begins with a short stroke at the left.",
];

export function unit10(a: SectionAuthor): FirstStepsUnit {
  const words = a.lexicon([
    ["アイス", "アイス", "ice cream|ice", undefined, "In the food context アイス often means ice cream. Some compounds use it to mean ice."],
    ["ケーキ", "ケーキ", "cake|a cake"], ["ココア", "ココア", "cocoa|hot cocoa"], ["テキスト", "テキスト", "text|textbook|a textbook"],
    ["タクシー", "タクシー", "taxi|cab|a taxi"], ["スカート", "スカート", "skirt|a skirt"],
    ["コート", "コート", "coat|a coat", undefined, "On a clothing label, コート means coat."],
  ]);
  const groups = [first.slice(0, 5), first.slice(5, 10), first.slice(10, 15), first.slice(15)];
  const contrast = [
    a.identify("シ", ["ツ"], "Which is katakana shi: シ or ツ?"), a.identify("ツ", ["シ"], "Which is katakana tsu: シ or ツ?"),
    a.identify("チ", row("テタ"), "Which represents chi: チ、テ、タ?"),
  ];
  const dictation = ["ケーキ", "ココア", "タクシー", "テキスト"].map(word => a.dictate(word));
  const discovery = (glyphs: string[], offset: number) => [
    { kind: "table" as const, title: "The same sounds in two scripts", headers: ["Katakana", "Hiragana"], rows: glyphs.map((glyph, i) => [glyph, basics[i + offset]]) },
    ...a.discoveries(glyphs),
  ];
  return { id: "first-katakana", title: "Discover Katakana", outcome: "Read the first 20 katakana and apply them to familiar loanwords.", nodes: [
    a.node(55, "katakana-vowels", "Katakana vowels", "kana", "Recognise ア、イ、ウ、エ、オ.", [
      a.note("A second kana script", "Katakana often appears in loanwords, names and signs. The vowel sounds also exist in hiragana."),
      ...discovery(groups[0], 0),
    ], a.families(groups[0], "ABC"), { kana: groups[0] }),
    a.node(56, "katakana-k", "Katakana K family", "kana", "Recognise カ、キ、ク、ケ、コ.", discovery(groups[1], 5),
      [...a.families(groups[1], "ABC"), ...groups[1].map(glyph => a.transfer(glyph))], { kana: groups[1] }),
    a.node(57, "katakana-s", "Katakana S family", "kana", "Recognise サ、シ、ス、セ、ソ.", discovery(groups[2], 10),
      a.families(groups[2], "ABC"), { kana: groups[2] }),
    a.node(58, "katakana-t", "Katakana T family", "kana", "Recognise the T row and distinguish シ from ツ.", [
      ...discovery(groups[3], 15), a.cards("Compare シ and ツ", shapePairs[0], shapeNotes[0]),
    ], [...a.families(groups[3], "ABC"), ...contrast, a.transfer("カ"), a.transfer("ス"), a.recall("コ")], { kana: groups[3] }),
    a.node(59, "first-loanwords", "Read your first loanwords", "vocabulary", "Read seven loanwords and use the long-vowel mark.", [
      a.note("A longer vowel", "The katakana mark ー commonly extends the preceding vowel. Japanese loanwords can differ in sound or meaning from the words they came from."),
      ...a.wordCards(words),
    ], [
      a.wordPick("ケーキ", ["ココア", "アイス"]), a.wordPick("タクシー", ["テキスト", "コート"]), a.meaning("スカート", "What does スカート mean?"),
      a.picturedWord("コート", ["スカート", "テキスト"], "coat", "Choose the label for the clothing shown."), a.produce("ココア", "Write the katakana word for cocoa."),
      a.writtenChoice("ー", ["ケ", "キ"], "Which symbol extends a vowel in ケーキ?", "ー extends the preceding vowel in ケーキ."),
    ], { kana: ["ー"], words }),
    a.node(60, "switch-kana-scripts", "Switch between writing systems", "reading", "Convert kana and read katakana without a hiragana guide.", [], [
      ...first.map(glyph => a.transfer(glyph)), ...["シ", "ツ", "ケ", "コ"].map(glyph => a.decode(glyph)),
      ...["アイス", "タクシー", "ケーキ"].map(word => a.meaning(word)), ...a.families(row("アカシツ"), "C"), ...dictation,
    ]),
    a.node(61, "first-katakana-milestone", "First katakana milestone", "checkpoint", "Demonstrate independent written knowledge of the first 20 forms.", [], [
      ...part("Katakana recognition", [...a.families(first, "B"), ...contrast]),
      ...part("Independent writing and loanword reading", [...a.families(first, "D"), a.decode("ケーキ", true), a.meaning("タクシー")]),
      ...part("Listening and dictation", [...a.families(first, "C"), ...dictation]),
    ], { minutes: 23 }),
  ] };
}

export function unit11(a: SectionAuthor): FirstStepsUnit {
  const words = a.lexicon([
    ["ハム", "ハム", "ham"], ["メモ", "メモ", "memo|note|a note"], ["テニス", "テニス", "tennis"], ["アニメ", "アニメ", "anime|animation"],
    ["ネクタイ", "ネクタイ", "necktie|tie|a tie"], ["マスク", "マスク", "mask|a mask|face mask"], ["ナイフ", "ナイフ", "knife|a knife"],
    ["ノート", "ノート", "notebook|a notebook"], ["ミス", "ミス", "mistake|error|a mistake"],
  ]);
  const groups = [middle.slice(0, 5), middle.slice(5, 10), middle.slice(10, 15), middle.slice(15)];
  const sound = row("ナネフホミメヤユヨ");
  const dictation = ["メモ", "テニス", "アニメ", "マスク", "ノート"].map(word => a.dictate(word));
  const discover = (index: number, name: string, focus: string) => {
    const group = groups[index];
    return a.node(62 + index, "katakana-" + name.toLowerCase(), "Katakana " + name + " family", "kana", focus, [
      ...a.discoveries(group), a.cards("Read the " + name + " row", group, focus),
    ], [...a.families(group, "ABC"), ...group.map(glyph => a.transfer(glyph))], { kana: group });
  };
  return { id: "expand-katakana", title: "Expand Your Katakana", outcome: "Read 38 basic katakana and use familiar loanwords.", nodes: [
    discover(0, "N", "Read ナ、ニ、ヌ、ネ、ノ and connect them with な、に、ぬ、ね、の."),
    discover(1, "H", "Read ハ、ヒ、フ、ヘ、ホ and listen to the Japanese fu in フ."),
    discover(2, "M", "Read マ、ミ、ム、メ、モ and compare the strokes in ミ and メ."),
    discover(3, "Y", "Read ヤ、ユ、ヨ and connect them with the three hiragana Y sounds."),
    a.node(66, "everyday-loanwords", "Everyday loanwords", "vocabulary", "Read and write words for familiar things and activities.", a.wordCards(words), [
      a.wordPick("ノート", ["メモ", "テニス"], "Which means notebook, the book you write notes in?"), a.meaning("テニス", "What does テニス mean?"),
      a.wordPick("ネクタイ", ["ナイフ", "マスク"]), a.wordPick("マスク", ["ネクタイ", "ナイフ"]), a.produce("ナイフ", "Type the katakana word for knife."),
      a.meaning("アニメ", "What does アニメ mean?"), a.wordPick("ミス", ["メモ", "ノート"], "Which word refers to a mistake?"),
    ], { words }),
    a.node(67, "katakana-dictation", "Listen and write katakana", "listening", "Transcribe sounds and distinguish word meaning from spelling.", [], [
      ...sound.map(glyph => a.dictate(glyph, true)), ...dictation, ...["テニス", "アニメ", "ネクタイ"].map(word => a.hearMeaning(word)),
    ]),
    a.node(68, "katakana-expansion-milestone", "Katakana expansion milestone", "checkpoint", "Demonstrate coverage of 18 new katakana and retain earlier forms.", [], [
      ...part("New and earlier katakana", [...a.families(middle, "B"), ...a.families(row("シツケオ"), "B")]),
      ...part("Independent recall and script conversion", [...a.families(middle, "D"), ...row("ナフモヨ").map(glyph => a.transfer(glyph))]),
      ...part("Loanword reading", [a.decode("テニス", true), a.meaning("アニメ"), a.wordPick("メモ", ["テニス", "ナイフ"])]),
      ...part("Listening and dictation", [...a.families(middle, "C"), ...dictation]),
    ], { minutes: 23 }),
  ] };
}

export function unit12(a: SectionAuthor): FirstStepsUnit {
  const words = a.lexicon([
    ["カメラ", "カメラ", "camera|a camera"], ["ホテル", "ホテル", "hotel|a hotel"], ["レストラン", "レストラン", "restaurant|a restaurant"],
    ["トイレ", "トイレ", "toilet|restroom|bathroom|a restroom"], ["ラーメン", "ラーメン", "ramen"], ["レモン", "レモン", "lemon|a lemon"],
    ["ロール", "ロール", "roll|a roll", undefined, "Here ロール labels a roll in a bakery."],
  ]);
  const directory = { kind: "word-scene" as const, title: "Building directory", text: "A visitor is checking the services available in this building.", referenceOnly: true,
    places: [{ label: "ホテル", meaning: "3F" }, { label: "トイレ", meaning: "2F" }, { label: "レストラン", meaning: "1F" }] };
  const labels = ["ホテル", "トイレ", "レストラン"];
  const contrast = shapePairs.flatMap(([left, right]) => [a.identify(left, [right]), a.identify(right, [left])]);
  const dictation = words.slice(0, 6).map(word => a.dictate(word));
  return { id: "basic-katakana", title: "Complete Basic Katakana", outcome: "Recognise and write all 46 modern basic katakana.", placement: true, nodes: [
    a.node(69, "katakana-r", "Katakana R family", "kana", "Read ラ、リ、ル、レ、ロ.", a.discoveries(last.slice(0, 5)),
      a.families(last.slice(0, 5), "ABC"), { kana: last.slice(0, 5) }),
    a.node(70, "final-katakana", "Final katakana characters", "kana", "Read ワ、ヲ、ン and distinguish ソ from ン.", [
      ...a.discoveries(last.slice(5), { "ヲ": "ヲ corresponds to を and is uncommon in everyday katakana. Charts may label the form wo." }),
      a.cards("Compare ソ and ン", shapePairs[1], shapeNotes[1]),
    ], a.families(last.slice(5), "ABC"), { kana: last.slice(5) }),
    a.node(71, "katakana-in-daily-life", "Katakana in everyday life", "vocabulary", "Read place names and everyday words.", [
      ...a.wordCards(words), a.example("オレンジ", "Orange. This supported preview includes ジ, which you will learn next.", "Preview an upcoming loanword"),
    ], [
      a.wordPick("ホテル", ["トイレ", "レストラン"]), a.wordPick("レストラン", ["ホテル", "トイレ"]), a.meaning("カメラ", "What does カメラ mean?"),
      a.produce("トイレ", "Write the Japanese word for restroom in katakana."), a.wordPick("ラーメン", ["レモン", "ロール"]),
      a.wordPick("レモン", ["ラーメン", "ロール"]),
    ], { words }),
    a.node(72, "katakana-shape-contrasts", "Master the confusing characters", "recognition", "Tell similar katakana apart using common handwriting patterns.", [
      ...shapePairs.map((pair, i) => a.cards("Compare " + pair.join(" and "), pair, shapeNotes[i])),
    ], [
      ...contrast, a.recall("ヌ"), a.decode("レモン", true, "remon", "Read レモン."), a.decode("トイレ", true, "toire", "Read トイレ."),
    ]),
    a.node(73, "katakana-real-words", "Listen and read real words", "listening", "Transcribe everyday katakana and use a directory to find services.", [directory], [
      ...dictation, ...["Which label shows where a visitor can eat?", "Which label identifies the restroom?", "Which label identifies accommodation?"].map((prompt, i) => {
        const word = ["レストラン", "トイレ", "ホテル"][i];
        return a.wordPick(word, labels.filter(label => label !== word), prompt, "Building directory · 3F ホテル · 2F トイレ · 1F レストラン");
      }),
    ]),
    a.node(74, "basic-katakana-checkpoint", "Basic katakana checkpoint", "checkpoint", "Show coverage across the 46 basic katakana.", [], [
      ...part("Basic katakana recognition", [...a.families(basic, "B"), ...contrast]),
      ...part("Independent katakana recall", a.families(basic, "D")),
      ...part("Cross-script reading and familiar words", [...row("ワロヌシツ").map(glyph => a.transfer(glyph)), a.decode("トイレ", true), a.meaning("カメラ"), a.produce("ホテル")]),
      ...part("Reviewed listening and dictation", [...a.families(basic, "C"), ...dictation]),
    ], { minutes: 40 }),
  ] };
}

export function unit13(a: SectionAuthor): FirstStepsUnit {
  const timing = a.lexicon([
    ["ベッド", "ベッド", "bed|a bed"], ["チケット", "チケット", "ticket|a ticket"], ["バッグ", "バッグ", "bag|a bag"], ["カップ", "カップ", "cup|a cup"],
    ["コーヒー", "コーヒー", "coffee"], ["ジュース", "ジュース", "juice"], ["フォーク", "フォーク", "fork|a fork"], ["パーティー", "パーティー", "party|a party"],
  ]);
  const loanwords = a.lexicon([
    ["コンピューター", "コンピューター", "computer|a computer"], ["スマートフォン", "スマートフォン", "smartphone|a smartphone|smart phone"],
    ["インターネット", "インターネット", "internet|the internet"], ["シャツ", "シャツ", "shirt|a shirt"], ["カード", "カード", "card|a card"],
    ["ファイル", "ファイル", "file|a file"], ["メニュー", "メニュー", "menu|a menu"], ["サンドイッチ", "サンドイッチ", "sandwich|a sandwich"],
    ["アイスクリーム", "アイスクリーム", "ice cream"], ["エレベーター", "エレベーター", "elevator|lift|an elevator|a lift"],
    ["パン", "パン", "bread"], ["バス", "バス", "bus|a bus", undefined, "Here バス is a bus used for transport."], ["テレビ", "テレビ", "television|TV|a television"],
    ["オレンジ", "オレンジ", "orange|an orange"],
  ]);
  const dictation = ["パン", "バス", "テレビ", "ベッド", "チケット", "コーヒー", "ジュース", "シャツ", "メニュー", "ファイル"].map(word => a.dictate(word));
  const groups = (list: string[][]) => list.map(group => a.cards("Combine a base with small kana", group, "Read the combination as a single rhythmic unit."));
  const small = a.writtenChoice("ッ", ["ツ", "プ"], "Identify the small ッ in カップ.", "ッ marks the doubled p before プ.");
  const long = a.writtenChoice("ー", ["ス", "ッ"], "Which symbol lengthens the vowel in ジュース?", "ー extends the vowel in ジュ.");
  return { id: "advanced-katakana", title: "Read Japanese Loanwords", outcome: "Read modified, contracted and extended katakana in everyday words.", placement: true, nodes: [
    a.node(75, "katakana-g-z", "Katakana G and Z families", "kana", "Match Japanese G and Z sounds to their katakana forms.", [
      a.note("Dakuten works in both scripts", "Dakuten changes カ to ガ and サ to ザ. The mark works as it does in hiragana."),
      ...a.discoveries(marked.slice(0, 10)),
    ], [...a.families(marked.slice(0, 10), "ABC"), ...marked.slice(0, 10).map(glyph => a.transfer(glyph))], { kana: marked.slice(0, 10) }),
    a.node(76, "katakana-d-b-p", "Katakana D, B and P families", "kana", "Read D, B and P sounds and use written context for ヂ and ヅ.", [
      a.note("Two kinds of marks", "Dakuten changes the T row and gives the H row B sounds. Handakuten gives the H row P sounds. Use spelling to distinguish ジ and ヂ, or ズ and ヅ."),
      ...a.discoveries(marked.slice(10)),
    ], [...a.families(marked.slice(10), "ABC"), ...marked.slice(10).map(glyph => a.transfer(glyph))], { kana: marked.slice(10) }),
    a.node(77, "first-katakana-contractions", "Basic contracted katakana", "kana", "Read the K, S, T, N and H contracted families.", [
      a.note("Small ャ, ュ and ョ", "Small katakana combines with the base to make a single rhythmic unit."), ...groups(contracted.slice(0, 5)),
    ], contracted.slice(0, 5).flatMap(group => a.families(group)), { kana: [...row("ャュョ"), ...contracted.slice(0, 5).flat()] }),
    a.node(78, "remaining-katakana-contractions", "Remaining common contracted katakana", "kana", "Read the M, R, G, J, B and P contracted families.",
      groups(contracted.slice(5)), contracted.slice(5).flatMap(group => a.families(group)), { kana: contracted.slice(5).flat() }),
    a.node(79, "extended-katakana", "Extended loanword sounds", "kana", "Recognise twelve modern loanword combinations.", [
      a.note("Japanese loanword sounds", "Small vowels combine with certain katakana in loanwords. Use the readings as a guide and listen to natural Japanese."),
      ...groups([extensions.slice(0, 4), extensions.slice(4, 6), extensions.slice(6, 9), extensions.slice(9)]),
    ], a.families(extensions), { kana: extensions }),
    a.node(80, "katakana-small-tsu-long-vowel", "Small ッ and long ー in loanwords", "vocabulary", "Preserve doubled consonants and long vowels in loanwords.", [
      a.note("Two timing marks", "Small ッ gives the following consonant doubled timing. ー lengthens the preceding vowel."), ...a.wordCards(timing),
    ], [
      a.wordPick("ベッド", ["チケット", "バッグ"]), a.wordPick("チケット", ["バッグ", "カップ"]), a.produce("コーヒー", "Write the katakana word for coffee."),
      a.wordPick("フォーク", ["カップ", "バッグ"]), small, long, a.decode("チケット", true), a.decode("パーティー", true),
    ], { kana: ["ッ"], words: timing }),
    a.node(81, "practical-loanwords", "Practical loanword vocabulary", "vocabulary", "Read loanwords found on menus, signs and devices.", a.wordCards(loanwords), [
      a.wordPick("メニュー", ["カード", "ファイル"]), a.meaning("エレベーター", "What does エレベーター mean?"),
      a.wordPick("コンピューター", ["インターネット", "スマートフォン"]), a.produce("シャツ", "Write the Japanese loanword for shirt."),
      a.meaning("サンドイッチ", "What does サンドイッチ mean?"), a.wordPick("カード", ["ファイル", "メニュー"]),
      a.wordPick("スマートフォン", ["コンピューター", "テレビ"], "Which word identifies a smartphone?"),
      a.wordPick("アイスクリーム", ["サンドイッチ", "オレンジ"], "Select the ice cream label."), a.meaning("オレンジ"),
    ], { words: loanwords }),
    a.node(82, "loanword-listening", "Loanword listening and typing", "listening", "Transcribe loanwords and demonstrate understanding in English.", [], [
      ...dictation, ...["テレビ", "バス", "メニュー", "コーヒー"].map(word => a.hearMeaning(word)),
    ]),
    a.node(83, "modified-katakana-milestone", "Modified katakana milestone", "checkpoint", "Use a broad range of modern katakana in independent reading and spelling.", [], [
      ...part("Modified katakana recognition and recall", a.families(marked, "BD")),
      ...part("Contracted and extended katakana", [...a.families(contracted.flat(), "B"), ...a.families(extensions, "B"), ...row("ガザデバパ").map(glyph => a.transfer(glyph))]),
      ...part("Timing and contextual reading", [small, long, a.decode("コーヒー", true), a.meaning("メニュー"), a.produce("シャツ")]),
      ...part("Reviewed listening and dictation", [...a.families(marked, "C"), ...dictation]),
    ], { minutes: 42 }),
  ] };
}
