import type { LessonBlock } from "../../../_shared/course.ts";
import { authorLesson, contrast, explain, passage, select, write, type Chapter, type Drill, type Lesson } from "./model.ts";
import { dictation, listenChoice, listenMeaning, produce } from "./multimodal.ts";

const hiragana = "Hiragana";
const katakana = "Katakana";
const practical = "Reading and communication";
const lessons: Lesson[] = [];
type Example = [japanese: string, meaning: string, note?: string];
type Choice = [prompt: string, correct: string, wrong: string[], explanation: string];
type Typed = [prompt: string, correct: string, explanation: string];
const word = ([japanese, meaning, focus]: Example): LessonBlock => ({ kind: "example", title: "Read and listen", japanese, english: meaning, audio: japanese, focus });
const choose = (question: Choice) => select(...question);
const type = (question: Typed) => write(...question);

function add(draft: Omit<Parameters<typeof authorLesson>[1], "subject" | "requires" | "requireApplication">) {
  const previous = lessons.at(-1);
  lessons.push(authorLesson("N5", { ...draft, subject: draft.kind === "reading" ? "Reading" : "Vocabulary",
    requires: previous ? [previous.id] : [], requireApplication: true }));
}

function kana(title: string, glyphs: string, readings: string, focus: string): LessonBlock {
  const sounds = readings.split(" ");
  const characters = Array.from(glyphs).map((glyph, index) => ({ glyph, reading: sounds[index] }));
  if (characters.length !== sounds.length) throw new Error("A kana group is missing its reading.");
  return { kind: "kana", title, focus, characters };
}

type Rows = {
  id: string; title: string; script: string; outcome: string; guide: string;
  groups: LessonBlock[]; examples: Example[]; recall: Choice; apply: Typed; repair: Choice;
  transfer: Choice; check: Typed; alternate: Typed; audio: Drill;
};

function rows(draft: Rows) {
  const { id, title, script, outcome, guide, groups, examples, recall, apply, repair, transfer, check, alternate, audio } = draft;
  add({ id, title, group: script, kind: "writing", skill: "reading", concept: "course:kana:" + id, outcome, minutes: 12,
    blocks: [explain("How to practise this group", guide), ...groups, ...examples.map(word)],
    recall: choose(recall), apply: type(apply), repair: choose(repair), check: type(check), alternate: type(alternate),
    practice: [choose(transfer), audio],
  });
}

const sound = (transcript: string, meaning: string, correct: string, distractors: string[], explanation: string) =>
  listenChoice("audio-recognition", { transcript, meaning }, "Which written form matches the audio?", correct, distractors, explanation);

rows({
  id: "hira-a-k", title: "First Japanese sounds", script: hiragana,
  outcome: "Read and write the five vowel kana and the K row in short words.",
  guide: "Say the five vowels evenly. Keep each vowel steady from start to finish. The K row puts k before those same vowels. On each card, compare the sound and shape, then read the example in even beats.",
  groups: [
    kana("Five vowel sounds", "あいうえお", "a i u e o", "The Japanese u is usually made with less lip rounding than the English sound in “boot.”"),
    kana("The K row", "かきくけこ", "ka ki ku ke ko", "Compare the shapes of け and こ in the cards. Each kana takes one beat."),
  ],
  examples: [["あい", "Love", "あ・い, two beats."], ["いえ", "Home or house", "い・え. Keep the vowels separate."], ["かお", "Face", "か・お."], ["こえ", "Voice", "こ・え."]],
  recall: ["Which hiragana has the sound ‘ku’?", "く", ["け", "こ", "う"], "く combines k with u."],
  apply: ["Write ‘kao’ (face) in hiragana.", "かお", "か・お are the two beats in かお."],
  repair: ["What vowel follows こ in こえ (voice)?", "え", ["お", "い", "う"], "Read こ・え."],
  transfer: ["Which word begins with the vowel sound ‘i’?", "いえ", ["あい", "かお", "こえ"], "The first beat of いえ is い."],
  check: ["Write the two hiragana for ‘ie’ (house).", "いえ", "い and え are separate vowels."],
  alternate: ["Write ‘koe’ (voice) in hiragana.", "こえ", "Write こ for ko and え for e."],
  audio: dictation({ transcript: "あい", meaning: "Love" }, "Write the two hiragana you hear.", "あい", [], "The sounds are a and i.", ["love"]),
});

rows({
  id: "hira-s-t", title: "The S and T rows", script: hiragana,
  outcome: "Read and type S- and T-row hiragana, including し, ち and つ.",
  guide: "The S row has し (shi). The T row has ち (chi) and つ (tsu). The t and s in ‘tsu’ begin the same beat. Keep the same rhythm when these sounds appear inside a word.",
  groups: [kana("The S row", "さしすせそ", "sa shi su se so", "Compare さ and き. Both have crossing strokes near the top."), kana("The T row", "たちつてと", "ta chi tsu te to", "Full-size つ has a vowel and a full beat.")],
  examples: [["すし", "Sushi", "す・し."], ["した", "Below", "し・た. In another context, した can also be a verb form."], ["つき", "Moon", "つ・き."], ["そと", "Outside", "そ・と."]],
  recall: ["Which character represents ‘chi’?", "ち", ["つ", "さ", "し"], "ち is in the T row. し is shi."],
  apply: ["Write ‘tsuki’ (moon) in hiragana.", "つき", "つ begins the word with tsu. き is ki."],
  repair: ["Which sound begins した?", "shi", ["chi", "tsu", "sa"], "し represents shi."],
  transfer: ["Which word ends with ‘to’?", "そと", ["した", "つき", "すし"], "The final character と is to."],
  check: ["Write ‘sushi’ in hiragana.", "すし", "Write す for su and し for shi."],
  alternate: ["Write ‘shita’ (below) in hiragana.", "した", "Write し for shi and た for ta."],
  audio: sound("そと", "Outside", "そと", ["した", "すし", "つき"], "The word ends with the T-row sound と."),
});

rows({
  id: "hira-n-h", title: "The N and H rows", script: hiragana,
  outcome: "Read and write N- and H-row hiragana in familiar words.",
  guide: "The N row starts each beat with n. For ふ, bring the lips gently toward each other and blow. An English f normally touches the upper teeth to the lower lip. The particles は and へ have special pronunciations inside sentences, which you’ll build on in later lessons.",
  groups: [kana("The N row", "なにぬねの", "na ni nu ne no", "Compare the loop of ぬ and ね. Pay attention to where the crossing begins."), kana("The H row", "はひふへほ", "ha hi fu he ho", "Compare は and ほ. The right side of ほ has an extra horizontal stroke.")],
  examples: [["ねこ", "Cat", "ね・こ."], ["はな", "Flower", "は・な. This reading can also mean nose."], ["ひと", "Person", "ひ・と."], ["ふね", "Boat or ship", "ふ・ね."]],
  recall: ["Which character represents ‘nu’?", "ぬ", ["ね", "の", "な"], "ぬ represents nu. ね represents ne."],
  apply: ["Write ‘fune’ (boat) in hiragana.", "ふね", "Write ふ for fu and ね for ne."],
  repair: ["Which kana starts the word ひと?", "ひ", ["ふ", "へ", "は"], "ひ is the first beat, hi."],
  transfer: ["Which word ends with the sound ‘na’?", "はな", ["ひと", "ふね", "ねこ"], "The second beat of はな is な."],
  check: ["Write ‘neko’ (cat) in hiragana.", "ねこ", "ね starts the word."],
  alternate: ["Write ‘hito’ (person) in hiragana.", "ひと", "The two beats are ひ and と."],
  audio: dictation({ transcript: "ねこ", meaning: "Cat" }, "Type the animal name you hear in hiragana.", "ねこ", [], "The first sound is ね and the second is こ.", ["cat", "a cat"]),
});

rows({
  id: "hira-m-y", title: "The M and Y rows", script: hiragana,
  outcome: "Read and write M- and Y-row hiragana, including ま, み, や and ゆ.",
  guide: "For the M row, close your lips lightly before the vowel. The modern Y row has three basic kana: や, ゆ and よ. Use these full-size kana as their own beats.",
  groups: [kana("The M row", "まみむめも", "ma mi mu me mo", "Trace ま and も separately and watch where the rounded stroke begins."), kana("The Y row", "やゆよ", "ya yu yo", "Give each full-size kana a full beat.")],
  examples: [["やま", "Mountain", "や・ま."], ["ゆめ", "Dream", "ゆ・め."], ["みみ", "Ear", "The same kana is written twice."], ["もも", "Peach", "も・も."]],
  recall: ["Which kana reads ‘mu’?", "む", ["め", "も", "み"], "む is mu."],
  apply: ["Write ‘yume’ (dream) in hiragana.", "ゆめ", "ゆ is yu and め is me."],
  repair: ["Which kana starts やま?", "や", ["ゆ", "よ", "ま"], "Read や・ま."],
  transfer: ["Which word repeats the beat ‘mi’?", "みみ", ["もも", "ゆめ", "やま"], "み is mi, so みみ repeats the sound."],
  check: ["Write ‘yama’ (mountain) in hiragana.", "やま", "Use や followed by ま."],
  alternate: ["Write ‘momo’ (peach) in hiragana.", "もも", "Write も twice."],
  audio: sound("みみ", "Ear", "みみ", ["もも", "やま", "ゆめ"], "The same mi sound occurs twice."),
});

rows({
  id: "hira-r-w", title: "The R and W rows and ん", script: hiragana,
  outcome: "Recognize the last basic hiragana rows and count the beat of ん.",
  guide: "Use a quick tongue tap for the Japanese r sound. The main modern W-row kana are わ and を. を usually marks what is acted on, as in ほんをよみます. In that use, it sounds like o. Give ん a separate timing beat, even at the end of a word.",
  groups: [kana("The R row", "らりるれろ", "ra ri ru re ro", "The tongue touches briefly near the ridge behind the upper teeth."), kana("W-row kana and ん", "わをん", "wa o n", "The reading o here is the usual pronunciation of the particle を.")],
  examples: [["さる", "Monkey", "さ・る."], ["わに", "Crocodile or alligator", "わ・に."], ["ほん", "Book", "ほ・ん, two beats."], ["そら", "Sky", "そ・ら."]],
  recall: ["Which character is a separate nasal beat?", "ん", ["る", "わ", "の"], "ん takes one beat."],
  apply: ["Write ‘hon’ (book) in hiragana.", "ほん", "Use ほ and finish with ん."],
  repair: ["Which kana reads ‘wa’ in わに?", "わ", ["れ", "ら", "を"], "わ starts わに."],
  transfer: ["How is the particle を usually pronounced?", "o", ["wo with a distinct w", "wa", "u"], "In standard modern Japanese, the particle is generally pronounced o."],
  check: ["Write ‘saru’ (monkey) in hiragana.", "さる", "The last sound is る."],
  alternate: ["Write ‘wani’ (crocodile) in hiragana.", "わに", "Use わ for wa and に for ni."],
  audio: sound("ほん", "Book", "ほん", ["ほ", "はな", "ふね"], "Listen through the final nasal beat ん."),
});

add({
  id: "hira-workshop", title: "Hiragana reading workshop", group: hiragana, kind: "reading", skill: "reading", concept: "course:kana:hiragana",
  outcome: "Read familiar words across the basic hiragana rows and repair common visual confusions.", minutes: 13,
  blocks: [
    explain("Read through the whole word", "Point to the first kana and say its beat. Continue to the word ending before guessing its meaning. In ほん, the second beat is ん. Compare it with はな, which has two vowel beats."),
    contrast("Names of similar shapes", "ぬ (nu) and め (me) both cross in the middle. ぬ has a curl at the end. わ (wa) and れ (re) start alike. The right side of わ loops, and れ turns out at the bottom."),
    word(["いぬ", "Dog", "い・ぬ. Look for the curl of ぬ."]), word(["ゆめ", "Dream", "ゆ・め. The め ends without the curl of ぬ."]),
    word(["これ", "This one", "こ・れ. Compare れ and わ."]), word(["はる", "Spring", "は・る."]),
  ],
  recall: select("Which pair contrasts ‘nu’ and ‘me’?", "ぬ・め", ["ね・の", "わ・れ", "さ・き"], "The curl on the second stroke distinguishes ぬ from め."),
  apply: write("Write ‘inu’ (dog) in hiragana.", "いぬ", "The second kana is ぬ (nu)."),
  repair: select("Which spelling ends with ‘re’?", "これ", ["こわ", "こね", "こぬ"], "れ has an outward finish on the right."),
  check: write("Write ‘haru’ (spring) in hiragana.", "はる", "The beats are は and る."),
  alternate: write("Write ‘sora’ (sky) in hiragana.", "そら", "Use そ for so and ら for ra."),
  practice: [select("A word card reads ゆめ. What does it say?", "Dream", ["Dog", "Sky", "Spring"], "ゆめ is dream."),
    dictation({ transcript: "いぬ", meaning: "Dog" }, "Type the word the speaker says.", "いぬ", [], "The final sound is nu.", ["dog", "a dog"])],
});

add({
  id: "hira-voiced", title: "Voiced and semi-voiced hiragana", group: hiragana, kind: "writing", skill: "reading", concept: "course:kana:voicing",
  outcome: "Use dakuten and handakuten to read and write voiced and p-row hiragana.", minutes: 15,
  blocks: [
    explain("Two marks and a small circle", "Two small strokes, called dakuten, change the consonant. The same kana with the mark shows the changed sound. A small circle, called handakuten, turns the H row into the P row."),
    kana("K row → G row", "がぎぐげご", "ga gi gu ge go", "か becomes が."),
    kana("S row → Z row", "ざじずぜぞ", "za ji zu ze zo", "し becomes じ (ji)."),
    kana("T row → D row", "だぢづでど", "da ji zu de do", "ぢ and づ sound like じ and ず in standard Japanese. Learn which spelling belongs to the word."),
    kana("H row → B row", "ばびぶべぼ", "ba bi bu be bo", "ふ becomes ぶ."),
    kana("H row → P row", "ぱぴぷぺぽ", "pa pi pu pe po", "The small circle distinguishes ぱ from ば."),
    word(["かぎ", "Key", "The second beat is ぎ."]), word(["みず", "Water", "The second beat is ず."]),
    word(["でんわ", "Telephone", "Three beats: で・ん・わ."]), word(["ぶた", "Pig", "The first beat is ぶ."]),
    contrast("When you see bread", "ぱん is useful for practising these sounds. The everyday spelling of bread is パン in katakana."),
  ],
  recall: select("Which kana has the small circle that makes the p sound?", "ぱ", ["ば", "は", "だ"], "The circle over は forms ぱ."),
  apply: write("Write ‘denwa’ (telephone) in hiragana.", "でんわ", "Use で with dakuten, then ん and わ."),
  repair: select("Which kana changes ふ to ‘bu’?", "ぶ", ["ぷ", "ぴ", "ば"], "Use two marks on ふ to write ぶ."),
  check: write("Write ‘kagi’ (key) in hiragana.", "かぎ", "The second kana has dakuten."),
  alternate: write("Write ‘buta’ (pig) in hiragana.", "ぶた", "Start with ぶ, followed by た."),
  practice: [select("Which kana ends みず?", "ず", ["す", "づ", "ち"], "Water is spelled みず, with ず."),
    select("Which kana changes せ to the ‘ze’ sound?", "ぜ", ["せ", "じ", "で"], "The dakuten on せ forms ぜ."),
    sound("でんわ", "Telephone", "でんわ", ["ぶた", "みず", "かぎ"], "The three beats are で・ん・わ.")],
});

add({
  id: "hira-timing", title: "Small kana and Japanese sound timing", group: hiragana, kind: "writing", skill: "reading", concept: "smart:word:gakkou",
  outcome: "Preserve small kana, doubled consonants and long vowels when writing familiar words.", minutes: 15,
  blocks: [
    explain("One combined beat", "Small ゃ, ゅ and ょ join the kana before them. きゃ, しゅ and ちょ have one beat each. Full-size や, ゆ or よ begins a separate beat. Compare きょ (one beat) with きよ (two)."),
    contrast("One extra beat", "Hold the next consonant for an extra beat when you see small っ. きて (come, in the て form) has two beats. きって (stamp) has three. There is no ‘tsu’ vowel in the middle of きって."),
    explain("Hold a vowel longer", "おばさん can mean aunt, while おばあさん can mean grandmother. Give the second あ its own beat. Common written long vowels also include おう, as in がっこう, and えい, as in せんせい. The exact spelling belongs to the word."),
    word(["きょう", "Today", "きょ・う, two beats."]), word(["がっこう", "School", "が・っ・こ・う, four beats."]), word(["おちゃ", "Tea", "お・ちゃ, two beats."]),
  ],
  recall: select("Which pair makes one combined beat?", "きょ", ["きよ", "きて", "きゆ"], "The small ょ joins き."),
  apply: write("Write ‘kitte’ (postage stamp) in hiragana.", "きって", "Put a small っ in the middle."),
  repair: select("Which meaning fits おばあさん?", "Grandmother", ["Aunt", "Younger sister", "Mother"], "The extra あ lengthens the vowel."),
  check: write("Write ‘gakkou’ (school) in hiragana.", "がっこう", "Use small っ and write the final long o with う."),
  alternate: write("Write ‘ocha’ (tea) in hiragana.", "おちゃ", "The word is お・ちゃ with small ゃ."),
  practice: [write("Write ‘kyou’ (today) in hiragana.", "きょう", "Join き and small ょ, then extend the vowel with う."),
    select("How many beats are there in きって?", "Three", ["One", "Two", "Four"], "Count き・っ・て.")],
});

rows({
  id: "kata-a-k", title: "First katakana sounds", script: katakana,
  outcome: "Read and write A- and K-row katakana and match them to hiragana sounds.",
  guide: "Katakana uses different shapes for familiar sounds. It often appears in loanwords and foreign names. Say あ and ア the same way while learning the two shapes.",
  groups: [kana("Katakana vowels", "アイウエオ", "a i u e o", "Compare アイウエオ with あいうえお."), kana("The katakana K row", "カキクケコ", "ka ki ku ke ko", "K adds a familiar consonant to each vowel.")],
  examples: [["カカオ", "Cacao", "カ occurs twice."], ["ココア", "Cocoa", "コ occurs twice."], ["エコ", "Eco-friendly or ecological, in labels and compounds", "エ・コ."]],
  recall: ["Which katakana has the same sound as け?", "ケ", ["ク", "コ", "エ"], "け and ケ both stand for ke."],
  apply: ["Write ‘kakao’ (cacao) in katakana.", "カカオ", "Write カ twice, then オ."],
  repair: ["Which vowel kana ends ココア?", "ア", ["オ", "イ", "エ"], "ア is a."],
  transfer: ["Which word begins with two ‘ko’ beats?", "ココア", ["カカオ", "エコ", "キク"], "コ represents ko."],
  check: ["Write ‘kokoa’ (cocoa) in katakana.", "ココア", "The final beat is ア."],
  alternate: ["Write ‘eko’ (eco) in katakana.", "エコ", "Use エ and コ."],
  audio: sound("ココア", "Cocoa", "ココア", ["カカオ", "エコ", "コカ"], "The two initial sounds are both コ."),
});

rows({
  id: "kata-s-t", title: "Katakana S and T rows", script: katakana,
  outcome: "Identify S- and T-row katakana and distinguish シ from ツ.",
  guide: "Listen for the same shi, chi and tsu sounds you learned in hiragana. Compare シ and ツ side by side. シ has its two short strokes down the left and the long stroke rises. ツ has its short strokes across the top and the long stroke sweeps down.",
  groups: [kana("The katakana S row", "サシスセソ", "sa shi su se so", "The short strokes of シ sit down its left side."), kana("The katakana T row", "タチツテト", "ta chi tsu te to", "The short strokes of ツ sit across the top.")],
  examples: [["テキスト", "Text or textbook", "テ・キ・ス・ト."], ["テスト", "Test", "テ・ス・ト."], ["タコス", "Tacos", "タ・コ・ス."]],
  recall: ["Which katakana represents ‘shi’?", "シ", ["ツ", "チ", "ソ"], "シ has its short strokes down the left."],
  apply: ["Write ‘tesuto’ (test) in katakana.", "テスト", "The three beats are テ・ス・ト."],
  repair: ["Which katakana represents ‘tsu’?", "ツ", ["シ", "ソ", "チ"], "Look for two short strokes across the top."],
  transfer: ["Which word starts with テ and has four beats?", "テキスト", ["テスト", "タコス", "ココア"], "テ・キ・ス・ト has four beats."],
  check: ["Write ‘takosu’ (tacos) in katakana.", "タコス", "Use タ, コ and ス."],
  alternate: ["Write ‘tekisuto’ (text) in katakana.", "テキスト", "Write キ after テ."],
  audio: sound("テスト", "Test", "テスト", ["タコス", "テキスト", "ココア"], "You hear three beats, テ・ス・ト."),
});

rows({
  id: "kata-n-h", title: "Katakana N and H rows", script: katakana,
  outcome: "Read and type the N and H rows in labels, names and loanwords.",
  guide: "Match each katakana to the sound you know from hiragana. Compare ナ and チ. チ has a short sloping stroke above the crossbar. The shape ヘ looks like hiragana へ.",
  groups: [kana("The katakana N row", "ナニヌネノ", "na ni nu ne no", "ノ is the single sweeping stroke."), kana("The katakana H row", "ハヒフヘホ", "ha hi fu he ho", "ハ has two separate strokes.")],
  examples: [["ハス", "Lotus, as on a plant label", "ハ・ス."], ["ナス", "Eggplant, often seen in food labels", "ナ・ス."], ["ヒナ", "A young bird", "ヒ・ナ. This spelling appears in animal descriptions."]],
  recall: ["Which is the katakana for ‘nu’?", "ヌ", ["フ", "ノ", "ネ"], "ヌ represents nu."],
  apply: ["Write ‘nasu’ (eggplant on a label) in katakana.", "ナス", "ナ is na and ス is su."],
  repair: ["What is the first sound of ハス?", "ha", ["hi", "na", "fu"], "ハ makes the sound ha."],
  transfer: ["Which character has the same sound and almost the same shape as へ?", "ヘ", ["ホ", "ハ", "ネ"], "Hiragana へ and katakana ヘ are close in shape."],
  check: ["Write the katakana for ‘ne’.", "ネ", "ネ corresponds to hiragana ね."],
  alternate: ["Write the katakana for ‘ho’.", "ホ", "ホ corresponds to hiragana ほ."],
  audio: sound("ナス", "Eggplant", "ナス", ["エコ", "カカオ", "テスト"], "The first sound is the N-row kana ナ."),
});

rows({
  id: "kata-m-y", title: "Katakana M and Y rows", script: katakana,
  outcome: "Read and write the M and Y rows without relying on romaji.",
  guide: "The M row has five characters. ヤ, ユ and ヨ make up the basic Y row. Use the card readings for the first pass, then reread the words by looking only at the Japanese.",
  groups: [kana("The katakana M row", "マミムメモ", "ma mi mu me mo", "Read マ and ム slowly and look at their lower ends."), kana("The katakana Y row", "ヤユヨ", "ya yu yo", "ユ has two horizontal levels. ヨ has three horizontal strokes.")],
  examples: [["メモ", "Note or memo", "メ・モ."], ["アニメ", "Animation or anime", "ア・ニ・メ."], ["ユキ", "Yuki, a given name shown here in katakana", "ユ・キ. A person’s usual name spelling can differ."]],
  recall: ["Which katakana reads ‘yo’?", "ヨ", ["ユ", "ヤ", "モ"], "ヨ is yo."],
  apply: ["Write ‘memo’ in katakana as it appears on a Japanese note.", "メモ", "Write メ for me and モ for mo."],
  repair: ["What is the final sound of アニメ?", "me", ["mo", "mi", "mu"], "メ represents me."],
  transfer: ["Which name begins with ‘yu’?", "ユキ", ["メモ", "アニメ", "タコス"], "The first kana of ユキ is ユ."],
  check: ["Write ‘anime’ in katakana.", "アニメ", "Write ア・ニ・メ."],
  alternate: ["Write the name ‘Yuki’ in katakana.", "ユキ", "Write ユ・キ."],
  audio: sound("アニメ", "Animation", "アニメ", ["メモ", "ユキ", "カカオ"], "The word ends with メ."),
});

rows({
  id: "kata-r-w", title: "Katakana R and W rows and ン", script: katakana,
  outcome: "Read R- and W-row katakana and distinguish ソ and ン in short words.",
  guide: "The R row uses the same quick tongue tap as hiragana. ワ and ン occur in ordinary katakana words. ヲ is rarely used in regular modern katakana spelling. Compare ソ, whose long line slopes down, with ン, whose line rises from the lower left.",
  groups: [kana("The katakana R row", "ラリルレロ", "ra ri ru re ro", "Say the beats with a light tongue tap."), kana("W-row kana and ン", "ワヲン", "wa o n", "The nasal ン counts as a beat.")],
  examples: [["カメラ", "Camera", "カ・メ・ラ."], ["ホテル", "Hotel", "ホ・テ・ル."], ["ワイン", "Wine", "ワ・イ・ン."], ["ソレ", "That one, shown in katakana for emphasis", "The ordinary spelling is それ."]],
  recall: ["Which kana represents the nasal beat?", "ン", ["ソ", "ツ", "シ"], "ン has a long stroke that rises from the lower left."],
  apply: ["Write ‘kamera’ (camera) in katakana.", "カメラ", "カ・メ・ラ spells camera."],
  repair: ["Which word ends with the nasal beat?", "ワイン", ["ホテル", "カメラ", "ソレ"], "ワイン ends in ン."],
  transfer: ["Which katakana has the same sound as れ?", "レ", ["ロ", "ル", "リ"], "れ and レ both have the reading re."],
  check: ["Write ‘hoteru’ (hotel) in katakana.", "ホテル", "Write ホ・テ・ル."],
  alternate: ["Write ‘wain’ (wine) in katakana.", "ワイン", "The last kana is ン."],
  audio: sound("ホテル", "Hotel", "ホテル", ["カメラ", "ワイン", "メモ"], "Listen for ル at the end."),
});

add({
  id: "kata-voiced", title: "Voiced katakana", group: katakana, kind: "writing", skill: "reading", concept: "course:kana:katakana-voicing",
  outcome: "Read and type voiced and p-row katakana in common loanwords.", minutes: 14,
  blocks: [explain("Apply the same marks", "Dakuten and handakuten work the same way in katakana as in hiragana. ハ, バ and パ share a shape. Start from the unmarked character and look for the pair of strokes or the circle."),
    kana("G and Z rows", "ガギグゲゴザジズゼゾ", "ga gi gu ge go za ji zu ze zo", "ガ comes from カ. ジ comes from シ."),
    kana("D row", "ダヂヅデド", "da ji zu de do", "ジ and ヂ share a reading in standard Japanese, as do ズ and ヅ."),
    kana("B and P rows", "バビブベボパピプペポ", "ba bi bu be bo pa pi pu pe po", "Compare pairs such as バ and パ."),
    word(["ガス", "Gas"]), word(["バス", "Bus"]), word(["ビル", "Building, especially a multistory building"]), word(["パン", "Bread"]), word(["ペン", "Pen"]), word(["ラジオ", "Radio"])],
  recall: select("Which kana begins パン?", "パ", ["バ", "ハ", "ペ"], "The circle over ハ gives the p sound."),
  apply: write("Write ‘basu’ (bus) in katakana.", "バス", "The word begins with the voiced バ."),
  repair: select("Which kana is ‘bi’?", "ビ", ["ピ", "ヒ", "ブ"], "Dakuten turns ヒ into ビ."),
  check: write("Write ‘pen’ (pen) in katakana.", "ペン", "ペ takes a circle. ン is the final nasal beat."),
  alternate: write("Write ‘biru’ (building) in katakana.", "ビル", "ビ has dakuten and ル is the second beat."),
  practice: [select("What does ガス mean?", "Gas", ["Bus", "Bread", "Pen"], "The first character ガ makes ga."),
    dictation({ transcript: "パン", meaning: "Bread" }, "Type the food name in katakana.", "パン", [], "Use パ with a small circle, then ン.", ["bread"])],
});

add({
  id: "kata-combinations", title: "Katakana sound combinations", group: katakana, kind: "writing", skill: "reading", concept: "course:kana:long-vowels",
  outcome: "Write common katakana words using small kana and long-vowel marks.",
  minutes: 14,
  blocks: [
    explain("Hold the sound you already have", "ー holds the preceding vowel for one more beat. In ケーキ, ケー holds e. In コーヒー, コー holds o and ヒー holds i."),
    contrast("Two jobs for small characters", "Small ャ, ュ and ョ join the beat before them, as in ピュ. Small ッ holds the next consonant for a beat, as in チケット. Some loanwords use small vowel characters, such as ファ in ファン or ティ in パーティー."),
    word(["コーヒー", "Coffee", "コ・ー・ヒ・ー."]), word(["ケーキ", "Cake", "ケ・ー・キ."]), word(["チケット", "Ticket", "チ・ケ・ッ・ト."]),
    word(["コンピューター", "Computer", "コ・ン・ピュ・ー・タ・ー."]), word(["ファン", "Fan", "ファ・ン."]),
  ],
  recall: select("Where does ー extend a vowel in ケーキ?", "After ケ", ["After キ", "Before ケ", "After both ケ and キ"], "The mark follows the vowel it extends."),
  apply: write("Write ‘coffee’ in katakana with its two long-vowel marks.", "コーヒー", "Both コ and ヒ take ー."),
  repair: select("Which marks an extra consonant beat in チケット?", "ッ", ["ー", "チ", "ト"], "ッ holds the next consonant for one beat."),
  check: write("Write ‘chiketto’ (ticket) in katakana.", "チケット", "Write small ッ before ト."),
  alternate: write("Write ‘keeki’ (cake) in katakana.", "ケーキ", "The long mark follows ケ."),
  practice: [select("Which combination spells ‘fa’?", "ファ", ["フア", "ヒャ", "フャ"], "Small ァ changes the vowel after フ."),
    select("Which part of コンピューター makes the combined ‘pyu’ beat?", "ピュ", ["ピユ", "コン", "ター"], "Small ュ joins ピ.")],
});

add({
  id: "kana-real-world", title: "Reading real-world Japanese", group: practical, kind: "reading", skill: "comprehension", concept: "course:kana:public-text",
  outcome: "Use mixed-kana signs, menus and labels to find practical information.", minutes: 12,
  blocks: [
    explain("Read for your purpose", "Look for the part you need first. At a station, find いりぐち or でぐち. At a café, skim for names of food and drinks. Katakana often marks loanwords, while particles and many native words appear in hiragana."),
    passage("At the station", "いりぐち →\nでぐち ←", "Entrance to the right. Exit to the left."),
    passage("At the café", "コーヒー\nケーキ\nパン", "Coffee, cake and bread."),
    passage("On the shelf", "みず と おちゃ", "Water and tea. と joins the two items."),
    word(["ユキ", "Yuki", "Some name badges use katakana for legibility, including for names that can be written in other scripts."]),
  ],
  recall: select("A label says みず と おちゃ. What two items are listed?", "Water and tea", ["Coffee and bread", "Tea and cake", "Water and coffee"], "と joins みず and おちゃ."),
  apply: write("Copy only the Japanese word for ‘exit’ from this sign.", "でぐち", "でぐち is the exit. いりぐち is the entrance.", { context: "いりぐち →\nでぐち ←" }),
  repair: select("What does いりぐち indicate?", "Entrance", ["Exit", "Toilet", "Café"], "The first part of いりぐち suggests entering."),
  check: write("A menu reads パン・ケーキ. Copy its word for ‘cake’.", "ケーキ", "ケーキ is cake. パン is bread."),
  alternate: select("A station sign reads でぐち →. Which way should someone who wants to leave go?", "Right", ["Left", "Straight ahead", "The sign gives no direction"], "でぐち is the exit and the arrow points right."),
  practice: [select("Which character joins two items in みず と おちゃ?", "と", ["み", "ず", "お"], "The particle と means ‘and’ in this list."),
    listenMeaning("practical-listening", { transcript: "パンとケーキ。", meaning: "Bread and cake." }, "What two foods are available?", "パンとケーキ", ["bread and cake", "cake and bread"], "The particle と joins bread and cake.", ["ケーキとパン"])],
});

add({
  id: "kana-spoken-mission", title: "First spoken Japanese mission", group: practical, kind: "application", skill: "contextual", concept: "course:greetings:public",
  outcome: "Choose a polite greeting, thank someone and recognize a simple response.", minutes: 12,
  blocks: [
    explain("Greet by time and situation", "おはようございます is a polite morning greeting. こんにちは works in the daytime and こんばんは in the evening. In the two latter greetings, the final は is pronounced wa."),
    word(["おはようございます", "Good morning"]), word(["こんにちは", "Hello or good afternoon"]), word(["こんばんは", "Good evening"]),
    word(["ありがとうございます", "Thank you"]), word(["すみません", "Excuse me or sorry", "Say it to get someone’s attention politely."]),
    passage("Two short replies", "はい。\nいいえ。", "Yes. No."),
    { kind: "speaking", title: "Listen and repeat", japanese: "おはようございます。", english: "Good morning.",
      focus: "Imagine arriving at class in the morning. Say the whole greeting, or read it quietly and type it in the next exercise.", audio: "おはようございます。" },
  ],
  recall: select("You pass your teacher in the evening. Which greeting fits?", "こんばんは", ["こんにちは", "いいえ", "おはようございます"], "こんばんは is an evening greeting."),
  apply: produce("A shop worker has just helped you. Type a polite ‘thank you’ in Japanese.", "ありがとうございます", ["どうもありがとうございます"],
    ["thank you", "thank you very much"], "ありがとうございます fits when someone has just helped.",
    ["The first beat is あ."]),
  repair: select("Which greeting fits a morning arrival at class?", "おはようございます", ["こんばんは", "いいえ", "すみません"], "おはようございます is a polite morning greeting."),
  check: select("You want to get someone’s attention in a shop. What can you say?", "すみません", ["いいえ", "こんばんは", "おはようございます"], "すみません is an appropriate attention-getter."),
  alternate: produce("Write the standard evening greeting in Japanese.", "こんばんは", [], ["good evening"], "Write final は, pronounced wa in this greeting."),
  practice: [
    select("What does いいえ mean as a direct reply?", "No", ["Yes", "Hello", "Thanks"], "はい is yes. いいえ is no."),
    listenChoice("dialogue-listening", { transcript: "はい。ありがとうございます。", meaning: "Yes. Thank you." }, "What does the speaker do after answering?", "Thanks someone", ["Apologizes", "Says good morning", "Says good evening"], "ありがとうございます is a thank-you."),
    dictation({ transcript: "こんにちは。", meaning: "Hello." }, "Type the greeting you hear.", "こんにちは", [], "The final は is pronounced wa in this greeting.", ["hello", "good afternoon"]),
  ],
});

export const expandedWriting: Chapter = {
  id: "writing", title: "Japanese Writing Foundations", outcome: "Read both kana scripts, preserve sound timing and use basic greetings.", challenge: true, lessons,
};
