import { kata, part, row, type SectionAuthor } from "./sectionAuthor.ts";
import { basics, combinations, extensions, modified } from "./sectionSounds.ts";
import type { FirstStepsUnit } from "./edition.ts";
import type { LessonBlock } from "../../../../_shared/course.ts";

const morning = "おはようございます";
const thanks = "ありがとうございます";
const excuse = "すみません";
const repeat = "もういちどおねがいします";
const coffee = "コーヒー、おねがいします";
const welcome = "どうぞ";

function labelScene(title: string, labels: string[], positions?: string[]): LessonBlock {
  return { kind: "word-scene", title, text: "Read the Japanese labels.", referenceOnly: true,
    places: labels.map((label, i) => ({ label, meaning: positions?.[i] ?? "" })) };
}

export function unit14(a: SectionAuthor): FirstStepsUnit {
  const greetings = a.lexicon([
    ["おはよう", "おはよう", "good morning", undefined, "Use this casual greeting with friends or people you know well."],
    [morning, morning, "good morning", undefined, "Use this polite morning greeting with a teacher or someone you have just met."],
    ["こんにちは", "こんにちは", "hello|good afternoon", "konnichiwa", "This daytime greeting ends in written は, pronounced wa here."],
    ["こんばんは", "こんばんは", "good evening", "konbanwa", "This evening greeting ends in written は, pronounced wa here."],
    ["おやすみなさい", "お休みなさい", "good night", undefined, "Use it when someone is going to sleep or you are parting for the night."],
  ]);
  const expressions = a.lexicon([
    [thanks, thanks, "thank you|thanks", undefined, "Use this polite thanks when someone helps you."],
    [excuse, excuse, "excuse me|sorry", undefined, "This can get someone's attention or express an apology."],
    ["はい", "はい", "yes|acknowledgement", undefined, "はい can acknowledge what was said without expressing agreement."],
    ["いいえ", "いいえ", "no"], ["おねがいします", "お願いします", "please", undefined, "Add this to a polite request."],
    [repeat, "もう一度お願いします", "once more please|please repeat that", undefined, "Use this when you need to hear something again."],
    ["わかりません", "分かりません", "I don't understand|I do not understand|I don't know", undefined, "It can express lack of understanding or knowledge, depending on the situation."],
    [welcome, welcome, "here you are|please go ahead", undefined, "Use どうぞ when offering something or inviting someone to proceed."],
  ]);
  const pen = a.lexicon([["ペン", "ペン", "pen|a pen"]]);
  const request = a.lexicon([[coffee, "コーヒー、お願いします", "Coffee, please", "koohii, onegai shimasu",
    "You can name what you want, then add おねがいします. コーヒーをお願いします is also a polite request."]]);
  const scenes = [
    { title: "Building directory", words: ["ホテル", "レストラン", "トイレ", "エレベーター"], positions: ["3F", "2F", "1F", "All floors"],
      prompts: [["トイレ", "Where is the restroom?"], ["エレベーター", "Which label identifies the elevator?"], ["レストラン", "Where can you eat?"]] },
    { title: "Café menu", words: ["コーヒー", "ジュース", "ケーキ", "サンドイッチ"], positions: ["¥350", "¥380", "¥420", "¥480"],
      prompts: [["コーヒー", "Which item is coffee?"], ["ケーキ", "Which item is cake?"], ["サンドイッチ", "Which item is a sandwich?"]] },
    { title: "Classroom objects", words: ["ほん", "えんぴつ", "ノート", "ペン"], positions: undefined,
      prompts: [["ほん", "Which label means book?"], ["えんぴつ", "Which label means pencil?"], ["ノート", "Which label means notebook?"], ["ペン", "Which label means pen?"]] },
  ];
  const sceneQuestion = ({ title, words }: { title: string; words: string[] }, word: string, prompt: string) =>
    a.wordPick(word, words.filter(value => value !== word), prompt, title + " · " + words.join("　"));
  const conversations = [
    a.dialogue([["Speaker A", morning + "。", "Good morning."], ["Speaker B", morning + "。", "Good morning."]],
      "Both speakers say good morning politely.", "When is this greeting normally used?", ["morning", "in the morning", "in the mornings"],
      { conceptWord: morning, words: [] }),
    a.dialogue([["Speaker A", welcome + "。", "Here you are."], ["Speaker B", thanks + "。", "Thank you."]],
      "Speaker A offers something. Speaker B expresses thanks.", "What does Speaker B express?", ["thanks", "gratitude", "thank you", "thankfulness"],
      { conceptWord: thanks, words: [welcome] }),
    a.dialogue([["Speaker A", excuse + "。" + repeat + "。", "Excuse me. Once more, please."], ["Speaker B", "はい。", "Yes."]],
      "Speaker A asks to hear something again. Speaker B acknowledges the request.", "What does Speaker A request?",
      ["for something to be repeated", "to repeat", "a repetition", "to hear it again", "please repeat", "repeat it", "say it again"],
      { conceptWord: repeat, words: [excuse, "はい"] }),
    a.dialogue([["Customer", coffee + "。", "Coffee, please."], ["Staff", "はい。", "Certainly."]],
      "The customer requests coffee. The staff member acknowledges the order.", "What does the customer request?", ["Coffee"],
      { conceptWord: coffee, words: ["はい", "コーヒー", "おねがいします"], distractors: ["Tea", "Juice", "Cake"], context: "At a café." }),
    a.dialogue([["Speaker A", excuse + "。", "Excuse me."], ["Speaker B", "はい。", "Yes?"]],
      "Speaker A says すみません to get the other person's attention politely.", "Why does Speaker A speak first?",
      ["to get the other person's attention", "to politely get the other person's attention", "to get their attention", "to attract attention"],
      { conceptWord: excuse, words: ["はい"], context: "A visitor approaches a staff member to ask for help." }),
  ];
  const practical = (word: string, prompt: string, variants: string[], explanation: string) => a.practical(word, prompt, variants, explanation);
  const responses = [
    practical(morning, "You see your teacher in the morning. What polite greeting would you say?", [], "Use おはようございます as a polite morning greeting."),
    practical(thanks, "Someone helps you. How would you thank them politely?", ["有難うございます"], "ありがとうございます is a polite way to thank someone."),
    practical(repeat, "You missed what someone said. Ask them politely to say it once more.", ["もう一度おねがいします", "もういちどお願いします", "もう一度お願いします"], "もういちどおねがいします asks for a repetition."),
    practical(coffee, "Order coffee politely at a café.", ["コーヒーをおねがいします", "コーヒー、お願いします", "コーヒーをお願いします",
      "コーヒーおねがいします", "コーヒーお願いします", "コーヒー,おねがいします", "コーヒー,お願いします"], "Name the drink, then say おねがいします. You can also use を after the drink."),
  ];
  const assessmentLabels = ["カメラ", "ほん", "トイレ", "コーヒー"];
  const mixed = [...a.families(basics, "B"), a.identify("め", row("ぬね")), a.identify("れ", row("ねわ"))];
  const hiraRecall = row("あこしつねふめよれを").map(glyph => a.recall(glyph));
  const kataRecall = row("アケシツヌホヨワンヲ").map(glyph => a.recall(glyph));
  return { id: "first-conversations", title: "Your First Japanese Conversations", outcome: "Read familiar signs, understand short dialogues and produce polite expressions.", placement: true, nodes: [
    a.node(84, "greetings", "Greetings throughout the day", "application", "Choose an appropriate greeting for the time and situation.", a.wordCards(greetings), [
      responses[0], practical("おはよう", "You greet a close friend informally in the morning. What would you say?", [], "おはよう is a casual morning greeting."),
      practical("こんにちは", "Use the standard daytime greeting to say hello in the afternoon.", [], "Use こんにちは during the day."),
      practical("こんばんは", "Greet someone in the evening.", [], "Use こんばんは to say good evening."),
      practical("おやすみなさい", "Say good night politely before sleeping.", ["お休みなさい"], "おやすみなさい is a polite good-night expression."),
    ], { words: greetings }),
    a.node(85, "polite-expressions", "Useful polite expressions", "application", "Choose expressions for thanks, attention, offers and repetition.", a.wordCards(expressions), [
      practical(excuse, "You want to get a stranger's attention politely. What do you say?", [], "Use すみません to get someone's attention."),
      responses[1], responses[2], practical("わかりません", "You want to say that you do not understand what was said.", ["分かりません"], "わかりません means you do not understand in this situation."),
      practical(welcome, "You offer someone an item. Say the short expression for 'Here you are.'", [], "どうぞ can accompany offering an item."),
    ], { words: expressions }),
    a.node(86, "japanese-signs-and-labels", "Reading Japanese signs and labels", "reading", "Identify services, food and classroom objects from Japanese labels.", [
      ...a.wordCards(pen), ...scenes.map(scene => labelScene(scene.title, scene.words, scene.positions)),
    ], [
      ...scenes.flatMap(scene => scene.prompts.map(([word, prompt]) => sceneQuestion(scene, word, prompt))),
      a.contextualTerms("コーヒー", "Which two items on this menu are drinks?", "コーヒー、ジュース",
        ["ジュース、コーヒー", "コーヒー,ジュース", "ジュース,コーヒー", "コーヒーとジュース", "ジュースとコーヒー"],
        "Café menu · コーヒー　ジュース　ケーキ　サンドイッチ", ["ジュース", "ケーキ", "サンドイッチ"]),
    ], { words: pen }),
    a.node(87, "first-conversation-listening", "Listen to your first conversations", "listening", "Understand the purpose and content of five short dialogues.", [
      a.note("A request at a café", "Say the item's name followed by おねがいします to ask for it politely."),
      a.example("ジュース、おねがいします。", "Juice, please.", "A request pattern"),
    ], conversations, { words: request }),
    a.node(88, "respond-in-japanese", "Listen, respond and produce", "application", "Write four practical Japanese responses and try optional shadowing.", [
      a.note("Choose a response", "Use the Japanese expression that fits each situation. You can try the optional speaking practice after the written questions."),
      ...[morning, thanks, excuse, repeat].map(word => a.speaking(word)),
    ], responses),
    a.node(89, "first-steps-assessment", "First Steps section assessment", "checkpoint", "Demonstrate the skills taught across all of First Steps.", [], [
      ...part("Hiragana recognition", mixed),
      ...part("Hiragana recall", hiraRecall),
      ...part("Modified-sound knowledge", [...a.families(modified.filter((_, i) => i % 5 === 0), "D"), ...a.families(combinations.map(group => group[0]), "B"),
        a.writtenChoice("きって", ["きて"], "Which form contains small っ?", "きって contains small っ.", "っ"), a.produce("がっこう")]),
      ...part("Katakana recognition", [...a.families(kata(basics), "B"), a.identify("シ", ["ツ"]),
        a.identify("ン", ["ソ"]), ...a.families(kata(modified.filter((_, i) => i % 5 === 3)), "B"), ...a.families(kata(combinations.map(group => group[1])), "B"),
        ...a.families(extensions, "B")]),
      ...part("Katakana recall", kataRecall),
      ...part("Japanese word reading", [a.decode("ねこ", true), a.decode("りょこう", true), a.decode("タクシー", true), a.decode("チケット", true)]),
      ...part("Vocabulary comprehension", [
        sceneQuestion({ title: "Shelf labels", words: assessmentLabels }, "コーヒー", "Which label identifies something that can be drunk?"),
        sceneQuestion({ title: "Building sign", words: ["エレベーター", "ノート", "ケーキ"] }, "エレベーター", "Which label helps you get to another floor?"),
        sceneQuestion({ title: "Desk labels", words: ["えんぴつ", "ほん", "ペン"] }, "えんぴつ", "Which label identifies a pencil?"),
        ...["ほし", "みせ", "ラーメン"].map(word => a.meaning(word)),
      ]),
      ...part("Sound discrimination", [a.soundContrast("さっか", "さか"), a.soundContrast("おばあさん", "おばさん"),
        ...a.families(row("しちつ"), "C"), ...a.families(row("シツン"), "C")]),
      ...part("Listening comprehension", [...["ほし", "テニス", "ノート"].map(word => a.hearMeaning(word)), ...conversations]),
      ...part("Japanese typing", [a.produce("くるま"), a.produce("ノート"), a.recall("ちょ"), a.recall("ファ"), a.dictate("きっぷ"), a.dictate("ベッド")]),
      ...part("Practical expression knowledge", [...responses.slice(0, 2), practical(repeat, "Write the Japanese expression used to politely ask someone to repeat.",
        ["もう一度おねがいします", "もういちどお願いします", "もう一度お願いします"], "Use もういちどおねがいします to ask someone to repeat what they said."), responses[3]]),
    ], { minutes: 55 }),
  ] };
}
