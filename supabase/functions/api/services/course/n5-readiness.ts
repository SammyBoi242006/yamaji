import type { Objective } from "../../../_shared/course.ts";
import { select, write, type Chapter, type Drill } from "./model.ts";
import { hear, hearMeaning, meaning, order, say, transcribe, unitChapter } from "./n5-units.ts";

const notice = "図書館のお知らせ\n今週、金曜日は休みです。木曜日は午後四時まで開いています。\n本は入り口の箱に入れてください。返すだけなら、休みの日も箱が使えます。";
const meeting = "ミカさんへ\n土曜日、九時に駅で会いましょう。駅の前の店でお茶を買ってから、バスに乗ります。\n雨なら、駅の中で待ってください。";

const workshops = unitChapter("integrated", "Foundations in Practice", "Combine vocabulary, kanji and grammar in original everyday situations.", "travel-mission", [
  { id: "review-vocabulary", title: "Comprehensive vocabulary workshop", goal: "Recall vocabulary in a situation and distinguish near alternatives.", kind: "vocabulary",
    teach: "Use the surrounding action to choose a word. 借りる is borrow; 買う is buy. 友達 is a person, 図書館 a place, and 切符 a thing you use to travel. Revisit due vocabulary in Smart Learning for spaced practice.",
    examples: [["図書館で本を借ります。", "I borrow a book at the library.", "としょかんでほんをかります"], ["駅で切符を買います。", "I buy a ticket at the station.", "えきできっぷをかいます"], ["友達とコーヒーを飲みます。", "I drink coffee with a friend.", "ともだちとコーヒーをのみます"]],
    recall: ["Which verb fits a library book you will return?", "借りる", ["買う", "飲む", "働く"]],
    apply: ["Write the Japanese word for the ticket bought before boarding.", "切符", "きっぷ"],
    repair: ["Which noun describes a person?", "友達", ["図書館", "切符", "お茶"]],
    check: ["Which word completes 夕方、駅で＿＿を買います to buy a ticket?", "切符", ["友達", "図書館", "午後"]],
    another: ["Write the dictionary form of ‘borrow’ in Japanese.", "借りる", "かりる"],
    practice: [hear(["切符を買います。", "I’ll buy a ticket."], "What will the speaker buy?", "A ticket", ["A book", "A bag", "Tea"], "切符 takes を as the thing purchased.")],
  },
  { id: "review-kanji", title: "Comprehensive kanji workshop", goal: "Read and distinguish common kanji words using their context.", kind: "kanji",
    teach: "Read a whole word. 生 in 先生 and 学生 has the same reading here. 日 in 日曜日 and 今日 does not have the same reading as an isolated character each time. The phrase 駅の前 places something in front of the station.",
    examples: [["先生／学生", "Teacher / student", "せんせい／がくせい"], ["駅の前", "In front of the station", "えきのまえ"], ["日曜日／今日", "Sunday / today", "にちようび／きょう"], ["電車", "Train", "でんしゃ"]],
    recall: ["Which spelling means ‘train’?", "電車", ["自転車", "学校", "先生"]],
    apply: ["Write the reading of 駅の前 in hiragana.", "えきのまえ"],
    repair: ["Which word names ‘today’?", "今日", ["日曜日", "昨日", "明日"]],
    check: ["Write the reading of 電車 in hiragana.", "でんしゃ"], another: ["Which kanji word means ‘student’?", "学生", ["学年", "先生", "学校"]],
    practice: [hear(["でんしゃ", "Train."], "Choose the kanji spelling that matches.", "電車", ["自転車", "駅", "日曜日"], "でんしゃ is the reading of 電車.", "audio-recognition")],
  },
  { id: "review-grammar", title: "Comprehensive grammar workshop", goal: "Choose particles and forms based on the meaning of a sentence.", skill: "particle",
    teach: "Find the job of the missing word first. In 駅にいます, に marks where someone is. In 駅で待ちます, で marks where the action happens. Before ください use the て-form for an affirmative request. With known objects, choose この + noun or standalone これ.",
    examples: [["駅に友達がいます。", "My friend is at the station.", "えきにともだちがいます"], ["駅で待ちます。", "I’ll wait at the station.", "えきでまちます"], ["ここで待ってください。", "Please wait here.", "ここでまってください"], ["この本は古くなかったです。", "This book wasn’t old.", "このほんはふるくなかったです"]],
    recall: ["Which particle fits the place of waiting in 駅＿待ちます?", "で", ["に", "を", "から"]],
    apply: ["Complete 駅＿友達がいます to mark where the friend is.", "に"],
    repair: ["Which form fits before ください to make an affirmative request?", "待って", ["待った", "待たない", "待つ"]],
    check: order("Build ‘May I read this book?’", ["この本を", "読んで", "もいいですか。"], "この modifies 本 and 読んで is the て-form before permission."),
    another: ["Type the polite past negative of 古い using くなかった.", "古くなかったです", "ふるくなかったです"],
    practice: [transcribe(["駅で待ってください。", "Please wait at the station."], "Type the request you hear.", ["えきでまってください"], "で marks the location and 待ってください is the request.")],
  },
  { id: "review-reading", title: "Reading comprehension laboratory", goal: "Read a notice and a connected message for an exception and a practical instruction.", kind: "reading", minutes: 14,
    teach: "Scan for the date and place. Then read the sentence near 休み or だけ to find the exception. In a message, follow から and conditional phrases such as 雨なら to see which instruction applies.",
    examples: [["金曜日は休みです。", "It’s closed on Friday.", "きんようびはやすみです"], ["返すだけなら", "If you only need to return it", "かえすだけなら"], ["土曜日、駅で会いましょう。", "Let’s meet at the station on Saturday.", "どようび、えきであいましょう"]],
    text: [notice, "The library is closed Friday and open until four Thursday. Put books in the return box. Returns are possible even on closed days."],
    recall: ["When is the library closed this week?", "Friday", ["Thursday", "Saturday", "Sunday"]],
    apply: meaning("Where can you return a book on a closed day?", "入り口の箱", ["the box at the entrance", "box at the entrance", "the return box", "the box"], "The return instruction directs readers to the box at the entrance.", notice),
    repair: ["What is the notice about?", "Library hours and book returns", ["A train departure", "A new café menu", "A school examination"]],
    check: select("Where should Mika wait if it rains?", "Inside the station", ["Outside the shop", "At the bus stop", "In the library"], "雨なら is the condition. 駅の中で待ってください gives the action.", meeting),
    another: write("Copy the day on which Mika should meet the sender.", "土曜日", "The message starts with 土曜日.", { context: meeting, variants: ["どようび"] }),
  },
  { id: "review-listening", title: "Listening comprehension laboratory", goal: "Extract an action, place, time and quantity from short everyday audio.", kind: "listening", minutes: 14,
    teach: "Before playing the clip, decide what you need to hear. Listen for a time before 時, a quantity before the request ending, and the location marked by で. Replay if needed. The written examples show the same clues in different situations.",
    examples: [["駅で会いましょう。", "Let’s meet at the station.", "えきであいましょう"], ["パンを二つください。", "Two bread rolls, please.", "パンをふたつください"], ["十時のバスに乗ります。", "I’ll take the ten o’clock bus.", "じゅうじのバスにのります"]],
    recall: ["Which expression gives a quantity?", "二つ", ["駅で", "十時", "バス"]],
    apply: ["Write the hiragana reading of 二つ.", "ふたつ"],
    repair: ["Which phrase tells you the place in 駅で会いましょう?", "駅で", ["会い", "ましょう", "です"]],
    check: ["In 十時のバスに乗ります, which service is selected?", "The ten o’clock bus", ["The two o’clock bus", "The ten o’clock train", "The bus to the station"]],
    another: ["Copy the time from 九時半に駅で会いましょう。", "九時半", "くじはん"],
    practice: [
      hearMeaning(["十時に駅で会いましょう。", "Let’s meet at the station at ten."], "What time do they plan to meet?", "十時", ["10", "10 o’clock", "ten"], "十時 before に marks the meeting time.", "practical-listening"),
      hear(["パンを二つください。はい、どうぞ。", "Two bread rolls, please. Yes, here you go."], "What does the listener hand over?", "Two bread rolls", ["Two cups of coffee", "One bread roll", "A bus ticket"], "パン is the item and 二つ is the quantity.", "dialogue-listening"),
      hear(["窓を開けてもいいですか。", "May I open the window?"], "Which reply gives permission?", "はい、いいですよ。", ["いいえ、いけません。", "三百円です。", "まっすぐ行ってください。"], "The speaker asks permission with てもいいですか."),
    ],
  },
  { id: "review-integrated-mission", title: "Integrated everyday Japanese mission", goal: "Plan an outing using a meeting arrangement and a polite shop request.", kind: "application", minutes: 14,
    teach: "Confirm the time and place before leaving. On the way, use a short polite request. If the instructions change because of rain, choose the conditional instruction in the message.",
    examples: [["九時に駅で会いましょう。", "Let’s meet at the station at nine.", "くじにえきであいましょう"], ["お茶を二つください。", "Two teas, please.", "おちゃをふたつください"], ["駅の中で待ってください。", "Please wait inside the station.", "えきのなかでまってください"]],
    text: [meeting, "Meet at the station at nine Saturday. Buy tea at the shop in front of the station before taking the bus. If it rains, wait inside the station."],
    speak: ["九時に駅で会いましょう。", "Let’s meet at the station at nine."],
    recall: ["What will they buy before boarding the bus?", "Tea", ["Coffee", "Books", "A bicycle"]],
    apply: say("Order two teas in Japanese.", "お茶を二つください。", ["おちゃをふたつください", "お茶を二つお願いします", "お茶二つください"], ["two teas please"], "Use the item, count and polite request ending."),
    repair: ["Where do they wait if it rains?", "Inside the station", ["In front of the library", "Inside the bus", "Outside the shop"]],
    check: order("Build ‘Let’s meet at the station at nine.’", ["九時に", "駅で", "会いましょう。"], "Time takes に and the place where you meet takes で.", [["駅で", "九時に", "会いましょう。"]]),
    another: ["Copy the Japanese weekday of the meeting.", "土曜日", "どようび"],
    practice: [hear(["お茶を二つください。", "Two teas, please."], "What does the customer order?", "Two teas", ["One tea", "Two coffees", "Two bread rolls"], "The speaker says お茶 and 二つ.", "practical-listening")],
  },
], "N5 practice assessment");

const listeningObjective = workshops.lessons.find(lesson => lesson.id === "review-listening")!.objectives[0];
const practiceAudio = [
  hear(["つぎのバスは十時半に駅を出ます。", "The next bus leaves the station at 10:30."], "When does the next bus leave?", "10:30", ["10:00", "11:30", "11:00"], "十時半 is half past ten.", "practical-listening"),
  hear(["明日の午後はどうですか。午後はちょっと。朝の九時にしましょう。いいですね。", "How about tomorrow afternoon? That’s difficult. Let’s make it nine in the morning. Sounds good."],
    "What time finally works for the speakers?", "Nine in the morning", ["Nine in the evening", "Two in the afternoon", "Tomorrow afternoon"], "The speakers settle on 朝の九時.", "dialogue-listening"),
  hear(["すみません。もう一度お願いします。", "Excuse me. Once more, please."], "What should the listener do?", "Say it again", ["Wait at the station", "Speak louder", "Buy a ticket"], "もう一度 requests one repetition."),
].map((drill, index) => drill({ objective: listeningObjective, level: "N5", subject: "Reading" }, "apply", 30 + index));

export const integrated: Chapter = { ...workshops, practiceMinutes: 18, practiceAudio };

const finalNotice = "学校のお知らせ\n金曜日、教室は午後三時に閉まります。図書館は午後五時まで開いています。\n本を返す人は、四時半までに図書館へ来てください。";
const finalPassage = "昨日、マリさんはバスで駅へ行きました。駅で友達に会って、二人で店に入りました。マリさんはお茶を飲みました。友達は水を飲みました。";
const finalDrafts: [string, Drill][] = [
  ["hira-timing", write("Write ‘chotto’ (a little) in hiragana, preserving both small kana.", "ちょっと", "Use small ょ after ち and small っ before と.")],
  ["kata-combinations", select("Which spelling represents ‘computer’?", "コンピューター", ["コンピユータ", "コンピユッタ", "コンプーター"], "Use small ュ and long vowel marks after ピュ and タ.")],
  ["intro-sentence", order("Build ‘Mori is a student.’", ["森さんは", "学生", "です。"], "The topic with は precedes the role and です.")],
  ["intro-questions", select("Which expression politely asks who that person is?", "あの方はどなたですか。", ["あの方は何時ですか。", "あの方はいつですか。", "あの方は学生でした。"], "どなた is a polite question word asking who.")],
  ["people-family", select("You’re telling a teacher about your own father. Which word ordinarily fits?", "父", ["お母さん", "父の友達", "先生"], "父 is usual when mentioning your own father to someone outside the family.")],
  ["people-possession", write("Fill 学生＿ノート to say ‘a student’s notebook’.", "の", "の connects the notebook to its owner.")],
  ["time-clock", select("Read 午前九時十五分.", "9:15 a.m.", ["9:15 p.m.", "9:50 a.m.", "10:15 a.m."], "午前 means a.m. and 十五分 is fifteen minutes.")],
  ["time-range", select("A sign says 木曜日から日曜日まで. Which day is the first day of the range?", "Thursday", ["Tuesday", "Sunday", "Saturday"], "The start comes before から.")],
  ["places-positions", write("Write the hiragana reading of 中 in 箱の中.", "なか", "箱の中 means inside the box.")],
  ["places-iru", select("Which sentence says there is a dog in the park?", "公園に犬がいます。", ["公園で犬があります。", "公園に本があります。", "犬の公園です。"], "Use に for location and います for the dog.")],
  ["routine-masu", write("Give the polite affirmative non-past of 書く.", "書きます", "The stem 書き takes ます.", { variants: ["かきます"] })],
  ["routine-action-place", write("Fill 家＿新聞を読みます with the particle marking where reading happens.", "で", "で marks the place of the action.")],
  ["food-wants", select("Which expression says ‘I want to drink tea’?", "お茶を飲みたいです。", ["お茶を飲みます。", "お茶が好きです。", "お茶を飲みません。"], "The pattern attaches たい to the stem 飲み.")],
  ["food-counters", select("A customer says 水を三本ください. How many bottles are requested?", "Three", ["One", "Two", "Four"], "三本 counts three long objects such as bottles.")],
  ["describe-negative", write("Write a polite negative of いい using くない.", "よくないです", "いい uses よく in the negative.")],
  ["describe-compare", select("店より駅のほうが近いです。Which place is closer?", "The station", ["The shop", "Both are equally close", "There is no comparison"], "駅 is followed by のほうが.")],
  ["past-negative-polite", write("Write the polite past negative of 飲む.", "飲みませんでした", "The polite stem 飲み is followed by ませんでした.", { variants: ["のみませんでした"] })],
  ["past-plain-ta", select("Which is the plain affirmative past of 書く?", "書いた", ["書いて", "書かない", "書きます"], "A godan verb ending in く usually takes いた in the plain past.")],
  ["connect-requests", select("What does この窓を開けないでください request?", "Leave this window closed", ["Open this window", "Open the door", "Ask permission to open a window"], "ないでください asks the listener to avoid the action.")],
  ["connect-permission", order("Build ‘May I take a photo here?’", ["ここで", "写真を", "撮って", "もいいですか。"], "The request for permission follows 撮って.", [["写真を", "ここで", "撮って", "もいいですか。"]])],
  ["travel-means", select("How does the person get home in 自転車で家へ帰ります?", "By bicycle", ["By train", "By bus", "On foot"], "自転車で gives the means of travel.")],
  ["travel-purpose", select("Why is the speaker going to the shop in 店へパンを買いに行きます?", "To buy bread", ["To eat lunch there", "To meet a teacher", "To return a book"], "買いに行きます gives the purpose of the trip.")],
  ["review-reading", select("What is the latest time for someone returning a book?", "4:30 p.m.", ["3 p.m.", "5 p.m.", "4 p.m."], "The final line asks people returning books to arrive by 4:30.", finalNotice)],
  ["review-integrated-mission", select("What did Mari’s friend drink?", "Water", ["Tea", "Coffee", "Milk"], "The last sentence switches the subject to the friend.", finalPassage)],
];

export function readinessAssessment(chapters: Chapter[]) {
  const lessons = new Map(chapters.flatMap(chapter => chapter.lessons.map(lesson => [lesson.id, lesson] as const)));
  return finalDrafts.map(([id, drill], index) => {
    const lesson = lessons.get(id);
    if (!lesson) throw new Error("Missing readiness objective for " + id);
    return drill({ objective: lesson.objectives[0] as Objective, level: "N5", subject: lesson.questions[0].question.subject }, "assessment", 10 + index);
  });
}
