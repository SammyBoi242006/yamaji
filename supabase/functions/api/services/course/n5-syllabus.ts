import type { LessonKind } from "../../../_shared/course.ts";
import type { Skill } from "../../../_shared/smart.ts";
import { authorLesson, example, explain, contrast, passage, select as q, write as w, type Chapter, type Drill, type Lesson } from "./model.ts";
import { writingChapter } from "./n5-writing.ts";

type Draft = { id: string; title: string; outcome: string; explanation: string; contrast: string; scenes: [string, string, string?][];
  drills: [Drill, Drill, Drill, Drill, Drill]; skill: Skill; kind: LessonKind; concept?: string; refs?: string[] };
const chapters: Chapter[] = [writingChapter];

function chapter(id: string, title: string, outcome: string, drafts: Draft[]) {
  let previous = chapters.at(-1)!.lessons.at(-1)!.id;
  const lessons: Lesson[] = drafts.map(draft => {
    const lesson = authorLesson("N5", { id: draft.id, title: draft.title, outcome: draft.outcome, kind: draft.kind, skill: draft.skill,
      concept: draft.concept ?? `course:n5:${draft.id}`, subject: draft.kind === "reading" ? "Reading" : draft.kind === "kanji" ? "Kanji" : draft.kind === "vocabulary" ? "Vocabulary" : "Grammar",
      requires: [previous], references: draft.refs,
      blocks: [explain("How it works", draft.explanation), ...draft.scenes.map(([japanese, english, reading], i) =>
        draft.kind === "reading" && i === 0 ? passage("Read the whole text", japanese, english, reading) : example(japanese, english, reading)),
        contrast("Notice the difference", draft.contrast)],
      recall: draft.drills[0], apply: draft.drills[1], repair: draft.drills[2], check: draft.drills[3], alternate: draft.drills[4],
    });
    previous = lesson.id;
    return lesson;
  });
  chapters.push({ id, title, outcome, lessons });
}

chapter("identity", "Introductions and Identity", "Greet someone, introduce yourself, and ask or answer simple identity questions.", [
  { id: "greetings", title: "Meeting someone", outcome: "Choose a greeting that fits the time or the relationship.", kind: "vocabulary", skill: "contextual", refs: ["word:こんにちは", "word:おはよう", "word:はじめまして", "word:どうぞよろしく"],
    explanation: "こんにちは is a daytime greeting. おはようございます is a polite morning greeting. はじめまして marks a first meeting; よろしくお願いします is a conventional closing to an introduction, inviting a good relationship.",
    scenes: [["はじめまして。田中です。よろしくお願いします。", "Nice to meet you. I’m Tanaka. I look forward to getting to know you.", "はじめまして。たなかです。よろしくおねがいします。"], ["おはようございます。", "Good morning."]],
    contrast: "ありがとう expresses thanks. It is not the standard opening when you meet someone for the first time.",
    drills: [q("Choose a polite morning greeting.", "おはようございます", ["こんばんは", "さようなら", "いただきます"], "おはようございます is the polite morning greeting."),
      q("A new teacher introduces herself. Which opening fits your reply?", "はじめまして", ["おやすみなさい", "ごちそうさま", "いただきます"], "はじめまして fits a first meeting."),
      q("Which expression is a greeting at night?", "こんばんは", ["こんにちは", "おはようございます", "どういたしまして"], "こんばんは is the evening greeting."),
      q("Which expression conventionally closes a first introduction?", "よろしくお願いします", ["おはようございます", "いただきます", "どういたしまして"], "よろしくお願いします conventionally follows an introduction."),
      q("You leave a friend at the end of a visit. Which farewell fits?", "さようなら", ["はじめまして", "こんにちは", "いただきます"], "さようなら is a farewell.")],
  },
  { id: "identity-desu", title: "Name, role and です", outcome: "State a role or identity with the polite noun pattern X は Y です.", kind: "grammar", skill: "formation", concept: "grammar:desu", refs: ["grammar:wa", "grammar:desu", "word:学生", "word:先生", "kanji:人", "kanji:学"],
    explanation: "Mark the topic with は, pronounced wa here. Finish a polite affirmative noun statement with です. A role or nationality can follow the topic. In a self-introduction, omit 私は when the speaker is already clear.",
    scenes: [["私は学生です。", "I am a student.", "わたしは がくせいです。"], ["マイです。ベトナム人です。", "I’m Mai. I’m Vietnamese.", "マイです。ベトナムじんです。"]],
    contrast: "学生です identifies someone as a student. 学生ます is not a noun sentence. Save ます for verbs.",
    drills: [w("Complete 私は学生＿＿＿。 to make a polite affirmative statement.", "です", "です completes a polite noun sentence."),
      w("Write ‘I am Tanaka’ politely using 田中, with or without 私は。", "田中です", "A name can stand directly before です.", { variants: ["私は田中です", "わたしは田中です", "たなかです", "わたしはたなかです"] }),
      q("What does 学生 mean here?", "Student", ["Teacher", "Company", "Book"], "学生 is a student."),
      w("Finish この人は先生＿＿＿。 with the polite affirmative ending.", "です", "先生 is a noun and takes です."),
      q("Which sentence identifies a person as a teacher?", "山田さんは先生です。", ["山田さんは学生です。", "山田さんは病院にいます。", "山田さんは本を読みます。"], "先生 means teacher in this context.")],
  },
  { id: "identity-questions", title: "Ask a short identity question", outcome: "Use か for a polite question and read yes or no replies.", kind: "application", skill: "particle", refs: ["grammar:ka-question", "grammar:de-wa-arimasen-ja-nai", "word:はい", "word:いいえ", "word:誰", "kanji:何"],
    explanation: "In polite Japanese, か at the end turns a statement into a question. Reply with はい or いいえ and a useful detail. ではありません is a polite noun negative. 誰 asks who, and 何 asks what.",
    scenes: [["先生ですか。いいえ、学生です。", "Are you a teacher? No, I’m a student."], ["あの人は誰ですか。山田さんです。", "Who is that person? It’s Yamada."]],
    contrast: "A question particle is part of the sentence. A question mark alone is not the form practised here.",
    drills: [w("Add the polite question particle in 学生です＿＿＿。", "か", "Sentence-final か marks a question."),
      q("Choose the polite question asking who that person is.", "あの人は誰ですか。", ["あの人は誰です。", "あの人はどこですか。", "あの人は先生です。"], "誰 asks ‘who’, and か makes it a question."),
      q("Which word begins a negative reply?", "いいえ", ["はい", "誰", "今日"], "いいえ signals ‘no’."),
      w("Finish これは何です＿＿＿。 to ask ‘What is this?’", "か", "何ですか asks what something is."),
      q("先生ですか。いいえ、先生ではありません。 What does the reply say?", "The speaker is not a teacher", ["The speaker is a teacher", "The speaker is asking who a teacher is", "The speaker teaches today"], "ではありません makes the identification negative.")],
  },
]);

chapter("relationships", "People and Relationships", "Introduce family and friends, show possession, and describe simple relationships.", [
  { id: "family", title: "Your family and someone else’s", outcome: "Use appropriate family terms when speaking to someone outside the family.", kind: "vocabulary", skill: "contextual", refs: ["word:家族", "word:お母さん", "word:お父さん", "kanji:母", "kanji:父"],
    explanation: "When speaking to an outsider about your own parents, 母 (はは) and 父 (ちち) are usual. お母さん and お父さん can address your parents or refer to someone else’s respectfully. This distinction depends on the situation.",
    scenes: [["母は会社で働きます。", "My mother works at a company.", "ははは かいしゃで はたらきます。"], ["お父さんはお元気ですか。", "Is your father well?"]],
    contrast: "姉 and 兄 refer to your own elder sister and brother in this setting. 妹 and 弟 refer to a younger sister and brother.",
    drills: [q("Which term usually refers to your own father when speaking to an outsider?", "父", ["お父さん", "母", "弟"], "父 (ちち) is the usual outsider-facing term for your own father."),
      q("You ask a friend about their mother. Which term fits?", "お母さん", ["母", "兄", "先生"], "お母さん is the respectful term in this context."),
      q("Which person is 妹?", "Younger sister", ["Older sister", "Younger brother", "Mother"], "妹 is a younger sister."),
      q("Who is meant by 私の兄?", "My older brother", ["My younger brother", "My older sister", "My friend"], "兄 means one’s own elder brother here."),
      q("Choose the usual word for your own mother when talking to your teacher.", "母", ["お父さん", "姉", "お母さん"], "母 (はは) fits the relationship in this setting.")],
  },
  { id: "possession", title: "Connect nouns with の", outcome: "Use の for ownership and relationships between nouns.", kind: "grammar", skill: "particle", concept: "grammar:no", refs: ["grammar:no", "word:私", "word:友達", "word:本", "kanji:本", "kanji:友"],
    explanation: "A の B makes A describe or identify B. In 私の本, 私 identifies the book’s owner. The same grammatical relationship can mean affiliation or type, as in 日本語の先生.",
    scenes: [["これは私の本です。", "This is my book."], ["田中さんは日本語の先生です。", "Tanaka is a Japanese-language teacher."]],
    contrast: "Think from left to right. 先生の本 is the teacher’s book, while 本の先生 does not express that relationship.",
    drills: [w("Write the particle in 私＿＿＿かばん (my bag).", "の", "の connects the owner and the bag."),
      w("Write ‘the teacher’s book’ using 先生 and 本。", "先生の本", "Place the owner before の and the object after it.", { variants: ["せんせいのほん", "先生のほん", "せんせいの本"] }),
      q("Which expression means ‘my friend’?", "私の友達", ["友達の私", "私と友達", "友達ですか"], "私の友達 uses 私 as the possessor."),
      w("Complete 母＿＿＿車 (my mother’s car) with one particle.", "の", "母 describes whose car it is."),
      q("What is 日本の学校?", "A school in Japan", ["Japan’s teacher", "A Japanese textbook", "A teacher’s schoolbag"], "日本 qualifies 学校.")],
  },
  { id: "together", title: "People together and people too", outcome: "Distinguish と for company or coordination from も for ‘also’.", kind: "application", skill: "particle", concept: "grammar:to-with", refs: ["grammar:to-with", "grammar:to-and", "grammar:mo", "word:一緒", "word:兄弟"],
    explanation: "A と B can connect nouns in a list. Before an action, 人と means ‘with someone’. も adds an item that shares an earlier statement, often replacing は or が.",
    scenes: [["兄と映画を見ます。", "I watch a film with my older brother."], ["姉は学生です。私も学生です。", "My sister is a student. I’m a student too."]],
    contrast: "母と行きます means ‘I go with my mother’. 母も行きます means ‘my mother goes too’. The two sentences highlight different information.",
    drills: [w("Complete 友達＿＿＿行きます to say ‘I go with a friend’. ", "と", "と marks the companion."),
      w("姉は学生です。私＿＿＿学生です。 Complete ‘I am also a student’. ", "も", "も adds the speaker to the previous statement."),
      q("Which phrase means ‘bread and milk’?", "パンと牛乳", ["パンも牛乳", "パンの牛乳", "パンに牛乳"], "と links the two nouns."),
      w("弟＿＿＿映画を見ます。 Add the particle for ‘with my younger brother’. ", "と", "弟と identifies the person you do it with."),
      q("母も行きます。 What does も convey?", "My mother goes too", ["I go with my mother", "Only my mother goes", "My mother did not go"], "も signals an addition to what was already mentioned.")],
  },
]);

chapter("time", "Numbers and Time", "Read quantities, interpret dates, and agree on a time.", [
  { id: "numbers", title: "Read numbers and count things", outcome: "Read basic Japanese numbers and match them to familiar quantities.", kind: "kanji", skill: "reading", concept: "kanji:十", refs: ["kanji:一", "kanji:十", "kanji:百", "kanji:千", "kanji:万", "word:二つ", "word:三つ"],
    explanation: "Build numbers by place: 十 is 10, 百 100, 千 1,000 and 万 10,000. 二十 is 20 and 二十一 is 21. The native series 一つ、二つ、三つ is useful for counting ordinary items without naming a specialized counter.",
    scenes: [["りんごを三つください。", "Three apples, please.", "りんごを みっつ ください。"], ["二十五です。", "It’s twenty-five.", "にじゅうごです。"]],
    contrast: "三つ is みっつ for three objects. 三時 is さんじ for three o’clock. The counter changes the reading.",
    drills: [q("Which is twenty?", "二十", ["十二", "二百", "二千"], "二 before 十 gives two tens."),
      w("Give the reading of 三つ in kana.", "みっつ", "The counter form for three ordinary objects is みっつ.", { kana: ["みっつ"] }),
      q("How many does 二つ describe?", "Two", ["Three", "Four", "Twenty"], "二つ is ふたつ, two items."),
      q("Read 四十七 as a quantity.", "47", ["74", "407", "17"], "四十 is forty, and 七 adds seven."),
      q("What does 百五十 mean?", "150", ["115", "105", "1,500"], "百 and 五十 give one hundred plus fifty.")],
  },
  { id: "calendar", title: "Days, months and dates", outcome: "Read common calendar labels and irregular early dates.", kind: "vocabulary", skill: "reading", refs: ["word:月曜日", "word:金曜日", "word:一日", "word:二日", "word:二十日", "kanji:月", "kanji:日"],
    explanation: "The month is its number plus 月. Watch irregular readings for April (しがつ), July (しちがつ), and September (くがつ). Many dates from one through ten have native readings, including ついたち, ふつか, みっか and とおか. The twentieth is はつか.",
    scenes: [["四月二日です。", "It is April 2.", "しがつ ふつかです。"], ["休みは金曜日です。", "The day off is Friday.", "やすみは きんようびです。"]],
    contrast: "一日 can mean ‘the first day of a month’ (ついたち) or ‘one day’ (いちにち). Look for the month or duration context.",
    drills: [q("In a calendar heading, what is 金曜日?", "Friday", ["Thursday", "Monday", "Sunday"], "金曜日 (きんようび) is Friday."),
      w("Give the kana reading of 二日 as a date.", "ふつか", "二日 is read ふつか in a date.", { kana: ["ふつか"] }),
      q("Which is April?", "四月", ["七月", "九月", "四日"], "四月 (しがつ) is April."),
      w("Read the date 二十日 in kana.", "はつか", "The twentieth is はつか.", { kana: ["はつか"] }),
      q("予約は九月一日です。 What is the date?", "September 1", ["January 9", "September 10", "July 1"], "九月 is September and 一日 following a month is the first.")],
  },
  { id: "clock", title: "Set a time to meet", outcome: "Read times and distinguish a fixed time from an approximate one.", kind: "application", skill: "particle", concept: "grammar:ni-time", refs: ["grammar:ni-time", "grammar:goro", "grammar:kara-from", "grammar:made", "kanji:時", "kanji:半", "kanji:午"],
    explanation: "Use 時 for the hour and 分 for minutes. 半 means half past. 午前 is a.m. and 午後 is p.m. A specific time can take に. ごろ marks an approximate time, while から and まで mark the start and end of a range.",
    scenes: [["午後三時半に会います。", "We will meet at 3:30 p.m."], ["九時から五時までです。", "It is from nine to five."]],
    contrast: "今朝 and 明日 already function as relative time expressions and commonly appear without に. 七時に names an exact clock time.",
    drills: [w("Which particle marks the exact time in 七時＿＿＿起きます。", "に", "Use に with the specified clock time."),
      q("Choose the time in 午後四時半に会います。", "4:30 p.m.", ["4:30 a.m.", "4:15 p.m.", "Half past five"], "午後 is p.m. and 半 is half past."),
      q("What does 八時ごろ mean?", "Around eight o’clock", ["Until eight", "Eight hours", "Exactly eight minutes"], "ごろ means around that time."),
      w("Complete 六時＿＿＿始まります to say the scheduled event starts at six.", "に", "に marks the fixed time of the event."),
      q("午後一時から三時まで。 When does it end?", "3 p.m.", ["1 p.m.", "1 a.m.", "3 a.m."], "まで marks the endpoint of the afternoon range.")],
  },
]);

chapter("places", "Everyday Objects and Places", "Identify objects and describe where people and things are.", [
  { id: "demonstratives", title: "This, that, and that one over there", outcome: "Choose the correct demonstrative from the speaker’s point of view.", kind: "grammar", skill: "contextual", refs: ["grammar:kore-sore-are-dore", "grammar:kono-sono-ano-dono", "word:これ", "word:その", "word:あれ"],
    explanation: "Use これ for something near you, それ for something near the listener, and あれ for something away from both. Which one is どれ. この, その and あの must come before a noun.", scenes: [["これは辞書です。", "This is a dictionary."], ["その本は先生のです。", "That book near you belongs to the teacher."]],
    contrast: "これ stands alone. この needs a following noun, as in この本. The choice is about relative position, not the type of thing.",
    drills: [q("You are holding a pen. Which word means ‘this one’?", "これ", ["それ", "あれ", "どれ"], "The object is near the speaker."), q("Give ‘that bag by you’.", "そのかばん", ["このかばん", "あのかばん", "それかばん"], "その modifies a noun near the listener."), q("Which form must be followed by a noun?", "この", ["これ", "そこ", "どれ"], "この is an attributive demonstrative."), q("Both speakers are far from a building. Which means ‘that building over there’?", "あの建物", ["この建物", "その建物", "あれ建物"], "あの modifies a noun far from both people."), q("You point to three umbrellas and ask which one belongs to the listener. Which form fits before ですか?", "どれ", ["この", "それ", "どの"], "どれ stands alone and means which one.")],
  },
  { id: "existence", title: "Say what is there", outcome: "Choose あります or います and mark the location with に.", kind: "grammar", skill: "formation", concept: "grammar:ga-aru-ga-iru", refs: ["grammar:ga-aru-ga-iru", "grammar:ni-location", "grammar:ga-subject", "word:ある", "word:いる", "kanji:中"],
    explanation: "For simple existence, the pattern is place に + thing/person が + あります or います. Use あります for inanimate things, and います for people and animals. When an entity is already the topic, it may take は instead of が.",
    scenes: [["机の上に本があります。", "There is a book on the desk."], ["教室に先生がいます。", "There is a teacher in the classroom."]], contrast: "In a sentence describing an action at a place, use で, as in 教室で勉強します. Existence at a place uses に.",
    drills: [w("机の上に本が＿＿＿。 Use the polite inanimate existence verb.", "あります", "Books are inanimate, so the polite verb is あります。"), w("公園に犬が＿＿＿。 Use the polite animate existence verb.", "います", "Animals take います in this pattern."), q("Which marks the place of existence in a basic います sentence?", "に", ["を", "で", "と"], "に marks where someone or something is."), w("部屋に猫が＿＿＿。 Complete the polite affirmative sentence.", "います", "Use います for a cat."), w("台所に冷蔵庫が＿＿＿。 Complete the polite affirmative sentence.", "あります", "Use あります for a refrigerator.")],
  },
  { id: "location-reading", title: "Read a simple room description", outcome: "Find an object from a description using 上, 下, 中 and 隣.", kind: "reading", skill: "comprehension", refs: ["kanji:上", "kanji:下", "kanji:中", "word:隣", "word:ここ", "word:図書館"],
    explanation: "Link a reference object to a position with の. 机の上 is on top of the desk; 机の下 is beneath it. 本棚の隣 is next to the bookcase. When reading, identify the reference object first.",
    scenes: [["机の上にノートがあります。ノートの下に手紙があります。机の隣にかばんがあります。", "A notebook is on the desk. A letter is under the notebook. A bag is next to the desk."], ["かばんの中に辞書があります。", "There is a dictionary inside the bag."]],
    contrast: "机の隣 means next to the desk. 机の上 means on its upper surface. Switching position words changes the answer.",
    drills: [q("What is under the notebook?", "A letter", ["A bag", "A desk", "A dictionary"], "ノートの下に手紙があります gives the location.", "机の上にノートがあります。ノートの下に手紙があります。机の隣にかばんがあります。"), q("Where is the key?", "Inside the bag", ["Under the chair", "Beside the desk", "On the table"], "かばんの中 is inside the bag.", "かばんの中にかぎがあります。"), q("Which is ‘under the chair’?", "いすの下", ["いすの上", "いすの隣", "いすの中"], "下 is below."), q("What is next to the door?", "An umbrella", ["A book", "A chair", "A notebook"], "ドアの隣 locates the umbrella.", "ドアの隣に傘があります。本はいすの上にあります。"), q("Where is the pen?", "On the table", ["Inside the bag", "Beneath the table", "Next to the door"], "テーブルの上 means on the table.", "ペンはテーブルの上にあります。かばんはドアの隣にあります。")],
  },
]);

chapter("routines", "Daily Routines", "Describe everyday actions using polite verb forms and basic particles.", [
  { id: "polite-present", title: "Describe a habit with ます", outcome: "Recognize and form common polite affirmative and negative verbs.", kind: "grammar", skill: "conjugation", concept: "grammar:masu", refs: ["grammar:masu", "grammar:masen", "word:食べる", "word:飲む", "kanji:食", "kanji:読"],
    explanation: "Japanese polite non-past forms describe habits and future actions. For 食べる, drop る and add ます or ません. For 飲む, the stem is 飲み. する and 来る are irregular: します and 来ます (きます). Learning the polite pair together helps.", scenes: [["毎朝、水を飲みます。", "I drink water every morning."], ["朝はコーヒーを飲みません。", "I don’t drink coffee in the morning."]],
    contrast: "ません is the polite negative. It does not make the sentence past. Use time words to establish when a non-past action occurs.",
    drills: [w("Write the polite affirmative non-past of 食べる。", "食べます", "Drop る from 食べる and add ます.", { kana: ["たべます"], assistedKana: "hiragana" }), w("Write the polite negative non-past of 飲む。", "飲みません", "飲み is the stem; ません is the negative ending.", { kana: ["のみません"], assistedKana: "hiragana" }), q("Which ending marks polite non-past negation?", "ません", ["ました", "ます", "でした"], "ません is negative, with non-past timing."), w("Write the polite affirmative non-past of 読む。", "読みます", "読む becomes 読み before ます.", { kana: ["よみます"] }), w("Write the polite affirmative non-past of する。", "します", "する uses the irregular stem し.")],
  },
  { id: "object-place", title: "Objects with を and actions with で", outcome: "Distinguish the object of an action from the place where it happens.", kind: "grammar", skill: "particle", concept: "smart:particle:action", refs: ["grammar:o", "grammar:de-place", "word:図書館", "word:読む", "kanji:書", "kanji:聞"],
    explanation: "を, normally pronounced o, marks a direct object. で marks the place of many actions. In a routine, name time or place as needed, then object and verb. Most conversational subjects are omitted when clear.", scenes: [["学校で日本語を勉強します。", "I study Japanese at school."], ["家で新聞を読みます。", "I read a newspaper at home."]],
    contrast: "図書館で本を読みます describes where you read. 図書館に行きます describes where you go.",
    drills: [w("Complete 新聞＿＿＿読みます。 with the object particle.", "を", "新 聞 is what you read, so use を."), w("Complete 図書館＿＿＿本を読みます。 with the action-location particle.", "で", "で identifies where the reading takes place."), q("Which word is acted on in 家で音楽を聞きます。?", "音楽", ["家", "聞きます", "で"], "を follows 音楽, what you listen to."), w("Complete 食堂＿＿＿昼ごはんを食べます。", "で", "The cafeteria is the site of eating."), w("Complete 手紙＿＿＿書きます to say ‘I write a letter’. ", "を", "手紙 is the object of 書きます.")],
  },
  { id: "routine-reading", title: "Follow a morning routine", outcome: "Extract the order, timing and location of events in a short account.", kind: "reading", skill: "comprehension", refs: ["word:起きる", "word:毎朝", "word:朝ごはん", "word:会社", "kanji:今", "kanji:毎"],
    explanation: "Read time words before translating the whole sentence. 毎朝 sets a habit. それから introduces a later action. Use に for specific times and pay attention to an omitted subject staying constant across sentences.", scenes: [["毎朝六時に起きます。家で朝ごはんを食べます。それから、七時半に会社へ行きます。", "Every morning, I get up at six, eat breakfast at home, then leave for work at 7:30."], ["日曜日は会社へ行きません。", "On Sundays I don’t go to work."]],
    contrast: "毎朝 gives frequency; 六時 gives time. Neither tells you where the event happens.",
    drills: [q("When does the speaker leave for work?", "7:30", ["6:00", "6:30", "7:00"], "七時半 is 7:30.", "毎朝六時に起きます。家で朝ごはんを食べます。それから、七時半に会社へ行きます。"), q("Where does the speaker eat breakfast?", "At home", ["At work", "At a café", "At school"], "家で tells you where the meal happens.", "毎朝、家で朝ごはんを食べます。"), q("Which signals the next event?", "それから", ["毎朝", "家で", "日曜日"], "それから means ‘after that’."), q("Which activity happens first?", "Getting up", ["Reading the newspaper", "Going to school", "Going home"], "The time expressions order the first and last actions.", "六時に起きます。朝ごはんを食べて、新聞を読みます。八時に学校に行きます。"), q("What does the speaker avoid on Saturdays?", "Going to work", ["Going for a walk", "Eating bread", "Getting up"], "会社へ行きません is the negative action.", "土曜日は会社へ行きません。朝、公園で散歩をします。")],
  },
  { id: "contextual-verbs", title: "Put a verb into context", outcome: "Complete common habit descriptions using the intended meaning.", kind: "application", skill: "contextual", concept: "smart:verb:eat", refs: ["word:食べる", "word:飲む", "word:読む", "grammar:masu"],
    explanation: "A familiar object often narrows the meaning of a missing verb, but more than one action may be plausible in isolation. In these exercises, the English clue fixes the intended action. You can state the meaning in English or fill the blank directly in Japanese.", scenes: [["毎朝パンを食べます。", "I eat bread every morning."], ["毎晩、寝る前に本を読みます。", "I read a book every night before bed."]], contrast: "The English answer eat demonstrates what the verb means here. A separate Japanese conjugation question tests whether you can produce 食べます independently.",
    drills: [w("毎朝パンを＿＿＿。 Give the habitual action ‘eat’ in context.", "食べます", "食べます is the polite affirmative form here.", { variants: ["食べる"], kana: ["たべます", "たべる"], english: ["eat"], acceptLatin: true, wrong: [{ text: "drink", error: "WRONG_WORD_SENSE" }, { text: "ate", error: "TENSE_ERROR" }] }), w("毎晩、寝る前に本を＿＿＿。 Complete the intended habit of reading.", "読みます", "読みます means read in this habitual sentence.", { variants: ["読む"], kana: ["よみます", "よむ"], english: ["read"], acceptLatin: true }), q("Which common action pairs with 水 in a drink order?", "飲みます", ["書きます", "読みます", "開けます"], "飲む means drink, and its polite form is 飲みます。"), w("毎朝、日本語のニュースを＿＿＿。 The habit is listening, not reading.", "聞きます", "聞きます means to listen to or hear.", { variants: ["聞く"], kana: ["ききます", "きく"], english: ["listen", "listen to", "hear"], acceptLatin: true }), w("毎日、手紙を＿＿＿。 The habit is writing letters.", "書きます", "書きます means to write.", { variants: ["書く"], kana: ["かきます", "かく"], english: ["write"], acceptLatin: true })],
  },
]);

chapter("shopping", "Food and Shopping", "Order items, understand quantities and prices, and state preferences.", [
  { id: "food-orders", title: "Order a meal or drink", outcome: "Make a polite request with a named item and quantity.", kind: "application", skill: "construction", refs: ["grammar:o-kudasai", "word:水", "word:お茶", "word:コーヒー", "kanji:水", "kanji:食"],
    explanation: "In a shop or café, item をください is a common polite request. Put the number of servings after the object marker in コーヒーを二つください. すみません gets attention politely; どうぞ accompanies an offer.",
    scenes: [["すみません。水をください。", "Excuse me. Water, please."], ["コーヒーを二つください。", "Two coffees, please."]], contrast: "ください follows the name of the desired item or an appropriate verb form. It does not by itself state a quantity.",
    drills: [q("Which expression is a polite request for water?", "水をください", ["水があります", "水が好きです", "水は飲みません"], "Item + をください requests the item."), w("Order one tea politely using お茶 and 一つ。", "お茶を一つください", "Item を, then the quantity, then ください.", { variants: ["おちゃをひとつください", "お茶をひとつください"] }), q("How many drinks are ordered in お茶を二つください?", "Two", ["One", "Three", "Five"], "二つ counts two items."), q("What is requested in パンを三つください。?", "Three pieces of bread", ["Two coffees", "Three glasses of water", "One sandwich"], "パン is bread and 三つ is three items."), w("Ask for milk using 牛乳 and ください。", "牛乳をください", "Use を before ください for the requested item.", { variants: ["ぎゅうにゅうをください"] })],
  },
  { id: "prices", title: "Ask for a price", outcome: "Ask いくらですか and interpret written prices in yen.", kind: "vocabulary", skill: "contextual", refs: ["word:いくら", "word:買う", "word:お金", "kanji:円", "kanji:百", "kanji:金"],
    explanation: "Use いくらですか to ask how much something costs. 円 is yen. In prices, the number precedes 円. Three hundred is 三百 (さんびゃく), six hundred is 六百 (ろっぴゃく), and eight hundred is 八百 (はっぴゃく).",
    scenes: [["これはいくらですか。三百円です。", "How much is this? It’s 300 yen."], ["全部で千二百円です。", "It is 1,200 yen in total."]], contrast: "いくつ asks how many; いくら asks how much, including price.",
    drills: [q("What question asks for a price?", "いくらですか。", ["いくつですか。", "いつですか。", "どこですか。"], "いくら is how much."), q("A tag reads 六百円. What is the price?", "600 yen", ["60 yen", "106 yen", "6,000 yen"], "百 is one hundred."), q("What does 全部で indicate?", "In total", ["By cash", "Every morning", "One of them"], "全部で introduces the combined amount."), q("The cashier says 千五十円. How much?", "1,050 yen", ["1,500 yen", "150 yen", "5,100 yen"], "千 plus 五十 gives 1,050."), q("A seller answers 八百円です. Which question fits?", "いくらですか。", ["どれですか。", "だれですか。", "なんじですか。"], "An amount in yen answers いくらですか。")],
  },
  { id: "preferences", title: "Likes, dislikes and choices", outcome: "Describe a preference and identify a choice in a short ordering exchange.", kind: "grammar", skill: "contextual", refs: ["grammar:ga-suki-ga-kirai", "grammar:ga-hoshii", "grammar:ni-suru", "word:好き", "word:嫌い", "word:料理"],
    explanation: "Use X が好きです to say you like X. X がほしいです expresses wanting a thing. X にします can state the item you decide to choose in an ordering situation.", scenes: [["魚が好きですが、今日はカレーにします。", "I like fish, but today I’ll have curry."], ["新しいかばんがほしいです。", "I want a new bag."]], contrast: "好き describes a preference. にします expresses the decision you make right now. A person can like one thing and order another.",
    drills: [q("Choose ‘I like tea’. ", "お茶が好きです。", ["お茶を飲みます。", "お茶がほしいです。", "お茶をください。"], "好き expresses liking."), q("What does the person order?", "Curry", ["Fish", "An orange", "No food"], "カレーにします is the decision.", "魚が好きですが、今日はカレーにします。"), q("What does ほしいです express?", "Wanting something", ["Being unable to find it", "Already paying for it", "Disliking something"], "ほしいです describes wanting a thing."), q("What is the chosen drink?", "Tea", ["Coffee", "Milk", "Water"], "The decision follows 今日は.", "コーヒーが好きです。でも、今日はお茶にします。"), q("Which says the speaker wants a book?", "本がほしいです。", ["本を読みます。", "本は机の上です。", "本を読みません。"], "ほしい describes wanting 本.")],
  },
]);

chapter("description", "Describing the World", "Describe places and objects, combine properties, and make a basic comparison.", [
  { id: "i-adjectives", title: "Use and negate い-adjectives", outcome: "Describe an object and form a common い-adjective’s non-past negative.", kind: "grammar", skill: "conjugation", concept: "grammar:ku-nai-katta-ku-nakatta", refs: ["grammar:ku-nai-katta-ku-nakatta", "word:高い", "word:安い", "word:大きい", "kanji:高", "kanji:大"],
    explanation: "Place an い-adjective directly before a noun, as in 大きい家. In a predicate, 高いです is polite. To make the plain non-past negative, replace final い with くない. いい uses よくない, based on the older form よい.", scenes: [["この店は高くないです。", "This store isn’t expensive."], ["大きい家です。", "It’s a big house."]], contrast: "高い can mean tall or expensive. A price context suggests expensive; height or elevation suggests tall.",
    drills: [w("Give the plain non-past negative of 高い。", "高くない", "Replace final い with くない.", { kana: ["たかくない"] }), q("Choose ‘a small room’. ", "小さい部屋", ["部屋の小さい", "小さいな部屋", "小さくない部屋"], "An い-adjective directly modifies the noun."), q("Which is the negative of いい?", "よくない", ["いくない", "いいではない", "いかった"], "いい follows the よい stem in this form."), w("Give the plain non-past negative of 新しい。", "新しくない", "新しい changes its い ending to くない.", { kana: ["あたらしくない"] }), q("このかばんは高くないです。 What does it say?", "This bag is not expensive", ["This bag is expensive", "The bag is not here", "The bag is large"], "Price is the likely sense of 高い for a bag in this contrast.")],
  },
  { id: "na-adjectives", title: "Use な-adjectives before nouns", outcome: "Distinguish a な-adjective’s noun-modifying form from its sentence ending.", kind: "grammar", skill: "formation", concept: "grammar:na-na-adjective", refs: ["grammar:na-na-adjective", "grammar:kute-de", "word:静か", "word:便利", "word:きれい"],
    explanation: "静か, 便利 and きれい need な before a noun: 静かな町. At the end of a polite affirmative sentence use 静かです. Link two properties with で after a な-adjective, or with くて after an い-adjective.", scenes: [["静かな町です。", "It’s a quiet town."], ["この部屋は明るくて広いです。", "This room is bright and spacious."]], contrast: "きれい ends in the written kana い but belongs to the な group. Say きれいな部屋, not きれい部屋.",
    drills: [w("Fill 静か＿＿＿町 (a quiet town).", "な", "な links 静か directly to a following noun."), q("Which phrase means ‘a clean room’?", "きれいな部屋", ["きれい部屋", "きれいです部屋", "部屋できれい"], "きれい takes な before 部屋."), q("Link 便利 and 静か in one sentence. Which connector follows 便利?", "で", ["な", "くて", "を"], "A な-adjective takes で when linking properties."), w("Fill 便利＿＿＿店 (a convenient shop).", "な", "便利 uses な before the noun."), q("Which ending is natural in この町は静か＿＿＿。?", "です", ["なです", "くです", "をです"], "A predicate uses 静かです.")],
  },
  { id: "comparison", title: "Compare two options", outcome: "Read a basic comparison and identify the preferred or more suitable option.", kind: "reading", skill: "comprehension", refs: ["grammar:yori", "grammar:no-hou-ga-yori", "grammar:to-to-dochira-ga", "word:近い", "word:遠い", "word:いちばん"],
    explanation: "A の方が B より X says A has more of quality X than B. For a choice between two things, use どちら. In a group, の中で and 一番 identify the highest degree of a property.", scenes: [["この店の方があの店より安いです。近いのはあの店です。", "This shop is cheaper than that one. The nearby one is that shop."], ["犬と猫とどちらが好きですか。", "Which do you like better, dogs or cats?"]], contrast: "より introduces the comparison baseline. It does not select the item with more of the property.",
    drills: [q("Which shop is cheaper?", "This shop", ["That shop", "Both are the same", "The text does not compare prices"], "この店の方が identifies the cheaper shop.", "この店の方があの店より安いです。"), q("Which word asks ‘which of the two’?", "どちら", ["どこ", "だれ", "いくつ"], "どちら asks which when there are two choices."), q("In A より B の方が大きい, which is bigger?", "B", ["A", "Both", "Neither"], "B の方 が marks the item with greater size."), q("Which route is faster?", "The train", ["The bus", "Walking", "Both are equally fast"], "電車の方が速い contrasts train and bus.", "バスは安いですが、バスより電車の方が速いです。"), q("Which item is described as lightest?", "The notebook", ["The dictionary", "The bag", "The pen"], "一番軽い means lightest.", "辞書とノートとかばんの中で、ノートが一番軽いです。")],
  },
]);

chapter("past", "Talking About the Past", "Say what you did, what you did not do, and what something was like.", [
  { id: "polite-past", title: "Polite past actions", outcome: "Form polite affirmative and negative past actions in everyday contexts.", kind: "grammar", skill: "conjugation", concept: "smart:verb:polite-past", refs: ["grammar:mashita", "grammar:masen-deshita", "word:昨日", "word:見る", "kanji:見", "kanji:後"],
    explanation: "Keep the stem and use ました for a polite affirmative past. Replace ません with ませんでした for the polite negative past. 昨日 and 昨夜 establish past time. The verb ending still needs to agree with the intended time.", scenes: [["昨日、映画を見ました。", "Yesterday I watched a movie."], ["昨夜はテレビを見ませんでした。", "I did not watch TV last night."]],
    contrast: "見ました means watched or saw. 見ませんでした means did not watch or see, while 見ません describes a non-past negative.",
    drills: [w("Write the polite affirmative past of 食べる。", "食べました", "The stem 食べ takes ました in the polite affirmative past.", { kana: ["たべました"], wrong: [{ text: "食べます", error: "TENSE_ERROR" }] }), w("Write the polite negative past of 飲む。", "飲みませんでした", "Attach ませんでした to 飲み.", { kana: ["のみませんでした"] }), q("Which phrase means ‘did not read’?", "読みませんでした", ["読みました", "読みません", "読みます"], "ませんでした is the polite past negative."), w("Write the polite affirmative past of 聞く。", "聞きました", "The polite stem of 聞く is 聞き.", { kana: ["ききました"] }), w("Write the polite negative past of 行く。", "行きませんでした", "The polite negative past is 行き＋ませんでした.", { kana: ["いきませんでした"] })],
  },
  { id: "past-description", title: "Describe how it was", outcome: "Distinguish noun and adjective past forms in a short description.", kind: "grammar", skill: "conjugation", refs: ["grammar:deshita", "grammar:ku-nai-katta-ku-nakatta", "word:楽しい", "word:寒い", "word:元気"],
    explanation: "A polite noun or な-adjective predicate uses でした for affirmative past. An い-adjective forms its own past with かった, or くなかった for plain negative past. Add です after those adjective forms for a polite tone.", scenes: [["旅行は楽しかったです。", "The trip was fun."], ["昨日は寒くなかったです。火曜日でした。", "It wasn’t cold yesterday. It was Tuesday."]],
    contrast: "静かでした is correct for the な-adjective. The い-adjective 楽しい becomes 楽しかった, and takes です afterward if needed.",
    drills: [w("Give the plain affirmative past of 楽しい。", "楽しかった", "Replace い with かった.", { kana: ["たのしかった"] }), q("Which form says ‘it was quiet’ politely?", "静かでした", ["静かかった", "静かです", "静かくない"], "The な-adjective uses でした."), q("Which expresses that it was not cold?", "寒くなかった", ["寒かった", "寒くない", "寒い"], "くなかった is past and negative."), w("Write the plain negative past of 忙しい。", "忙しくなかった", "The ending for an い-adjective is くなかった.", { kana: ["いそがしくなかった"] }), q("昨日は休みでした。 What did the speaker say?", "Yesterday was a day off", ["Tomorrow is a day off", "Yesterday was busy", "There was no day off"], "休み was the state yesterday, as でした marks.")],
  },
  { id: "past-reading", title: "Read an account of yesterday", outcome: "Separate events, non-events, and descriptions in a short account.", kind: "reading", skill: "comprehension", refs: ["word:昨夜", "word:一昨日", "word:公園", "word:雨", "kanji:雨", "kanji:前"],
    explanation: "Locate the time expression and the sentence-final forms. Note でも as a contrast marker. Keep a list of what actually happened, then check which actions have negative endings.", scenes: [["昨日は雨でした。公園に行きませんでした。家で映画を見ました。映画はおもしろかったです。", "It rained yesterday. I did not go to the park. I watched a film at home. It was interesting."], ["一昨日は晴れでした。", "It was sunny the day before yesterday."]],
    contrast: "行きませんでした is a non-event. Don't infer a visit just because a destination word appears.",
    drills: [q("What did the speaker do?", "Watched a film", ["Went to the park", "Went shopping", "Visited a friend"], "映画を見ました gives a completed action.", "昨日は雨でした。公園に行きませんでした。家で映画を見ました。"), q("When was it sunny?", "The day before yesterday", ["Yesterday", "Tomorrow", "Sunday"], "一昨日 refers to two days ago.", "一昨日は晴れでした。昨日は雨でした。"), q("Which ending signals the action did not happen?", "ませんでした", ["ました", "でした", "ます"], "ませんでした is the negative past.") , q("What happened after lunch?", "The speaker bought a book", ["The speaker met a teacher", "The speaker went home immediately", "The speaker went to the library"], "買いました is affirmative; the library sentence is negative.", "昼ごはんの後で、本を買いました。図書館には行きませんでした。"), q("What was the restaurant like?", "Small but clean", ["Large but dirty", "Quiet and cheap", "Small and dirty"], "小さかった and きれいでした state the two properties.", "昨日、新しい店に行きました。店は小さかったですが、きれいでした。")],
  },
]);

chapter("actions", "Connecting Actions", "Form the て-form, make requests, and explain what is happening.", [
  { id: "te-forms", title: "Build the て-form", outcome: "Form beginner て-forms from representative verb groups.", kind: "grammar", skill: "conjugation", concept: "grammar:te", refs: ["grammar:te", "word:書く", "word:話す", "word:読む", "word:行く"],
    explanation: "With ichidan verbs, drop る and add て. With godan verbs ending う・つ・る use って, む・ぶ・ぬ use んで, く usually takes いて, ぐ takes いで, and す takes して. 行く is exceptional: 行って. する becomes して, and 来る becomes 来て (きて).",
    scenes: [["手紙を書いて、友達に出します。", "I write a letter and send it to a friend."], ["パンを食べて、学校に行きます。", "I eat bread and go to school."]],
    contrast: "You cannot classify every verb ending in る as ichidan. 食べる becomes 食べて, but 帰る becomes 帰って. Learn group and form together.",
    drills: [w("Give the て-form of 書く。", "書いて", "書く uses the regular く → いて change.", { kana: ["かいて"] }), w("Give the て-form of 飲む。", "飲んで", "む endings change to んで.", { kana: ["のんで"] }), q("Which is the exceptional form of 行く?", "行って", ["行いて", "行て", "行いで"], "行く is the important く exception."), w("Give the て-form of 話す。", "話して", "す changes to して.", { kana: ["はなして"] }), w("Give the て-form of 帰る。", "帰って", "帰る is godan and changes to 帰って.", { kana: ["かえって"] })],
  },
  { id: "te-requests", title: "Requests and permission", outcome: "Tell a request from permission and a request to avoid an action.", kind: "application", skill: "contextual", refs: ["grammar:te-kudasai", "grammar:naide-kudasai", "grammar:te-mo-ii", "grammar:te-wa-ikenai"],
    explanation: "A て-form plus ください is a polite request. ないでください asks someone not to do something. てもいいですか asks permission to do it. Recognize the ending before deciding if the speaker is asking you to act or asking whether they may act.",
    scenes: [["窓を開けてください。", "Please open the window."], ["ここで写真を撮ってもいいですか。", "May I take photos here?"]], contrast: "写真を撮らないでください means ‘please don’t take photos’. 撮ってください asks for the opposite.",
    drills: [q("What does 入ってください request?", "Please come in", ["May I come in?", "Please don’t enter", "I already entered"], "てください is a request to do the action."), q("Choose a permission question.", "ここに座ってもいいですか。", ["ここに座ってください。", "ここに座らないでください。", "ここに座りました。"], "てもいいですか asks for permission."), q("Which ending asks a person to refrain from an action?", "ないでください", ["てください", "ました", "てもいいです"], "ないでください combines negation and a polite request."), q("A sign says ここでタバコを吸わないでください。 What should visitors do?", "Refrain from smoking here", ["Smoke here", "Ask to buy cigarettes", "Take away their bicycles"], "吸わないでください asks visitors not to smoke."), q("Which is a polite request to wait?", "待ってください。", ["待ちました。", "待たないでください。", "待ってもいいですか。"], "待ってください asks the other person to wait.")],
  },
  { id: "actions-in-progress", title: "What are they doing now?", outcome: "Interpret ています and distinguish ongoing action from a sequence.", kind: "reading", skill: "comprehension", refs: ["grammar:te-iru", "grammar:te-kara", "grammar:mae-ni", "word:今", "word:待つ", "kanji:今"],
    explanation: "ている or ています can describe an action in progress. Some verbs instead describe a continuing state, such as 住んでいます (lives there). てから means ‘after doing’, so the following verb tells you the next action.", scenes: [["姉は今、手紙を書いています。私は本を読んでいます。書いてから、姉は郵便局へ行きます。", "My sister is writing a letter now. I’m reading a book. After writing, she will go to the post office."], ["東京に住んでいます。", "I live in Tokyo."]],
    contrast: "書いています says writing is happening now. 書いてから puts another action after writing.",
    drills: [q("What is the sister doing now?", "Writing a letter", ["Reading a book", "Walking to the post office", "Buying stamps"], "今 and 書いています mark the ongoing action.", "姉は今、手紙を書いています。私は本を読んでいます。"), q("Which happens after eating?", "The speaker goes for a walk", ["The speaker gets up", "The speaker cooks", "The speaker goes to bed"], "食べてから sets the point after eating.", "朝ごはんを食べてから、公園を散歩します。"), q("What does 住んでいます usually express?", "A continuing state of living somewhere", ["A request to move", "A completed visit", "A refusal to travel"], "住む in this form describes a continuing state."), q("What is the student doing now?", "Waiting for a friend", ["Buying a book", "Reading a letter", "Riding a train"], "待っています describes the current action.", "学生は駅で友達を待っています。友達と本屋へ行きます。"), q("When will they call?", "After school finishes", ["Before school starts", "During lunch", "Yesterday"], "終わってから places the call after school ends.", "学校が終わってから、母に電話します。")],
  },
]);

chapter("travel", "Getting Around", "Choose transport, follow directions, and describe a trip.", [
  { id: "destinations", title: "Mark a destination or a means", outcome: "Choose に or へ for a destination and で for the means of travel.", kind: "grammar", skill: "particle", concept: "smart:particle:destination", refs: ["grammar:ni-destination", "grammar:e", "grammar:de-means", "word:駅", "word:電車", "kanji:行", "kanji:車"],
    explanation: "A destination can take に or へ with a movement verb. に commonly identifies a destination and へ emphasizes direction, but both can fit 学校に／へ行きます. A vehicle before で names how you travel.", scenes: [["電車で学校に行きます。", "I go to school by train."], ["駅へ歩きます。", "I walk toward the station."]], contrast: "駅で待ちます uses で for a place where something happens. バスで行きます uses で for the means of transport.",
    drills: [w("Add a Japanese destination particle in 学校＿＿＿行きます。", "に", "Both に and へ are appropriate for the destination of 行きます.", { variants: ["へ"], wrong: [{ text: "で", error: "PARTICLE_ERROR" }] }), w("Complete バス＿＿＿行きます to say ‘I go by bus’. ", "で", "で marks the means of transport."), q("Which phrase means ‘by bicycle’?", "自転車で", ["自転車に", "自転車へ", "自転車の"], "で marks the means in this phrasing."), w("駅＿＿＿行きます。 Add a destination particle.", "に", "Both に and へ fit with a destination.", { variants: ["へ"] }), w("飛行機＿＿＿行きます。 Add the particle meaning ‘by’. ", "で", "で identifies how the journey is made.")],
  },
  { id: "directions", title: "Read a short set of directions", outcome: "Follow landmarks and direction words in a route description.", kind: "reading", skill: "comprehension", refs: ["word:交差点", "word:まっすぐ", "word:右", "word:左", "word:曲る", "kanji:右", "kanji:左"],
    explanation: "Read まっすぐ as straight ahead. 右 and 左 mean right and left. 交差点 is an intersection. At a turn, the direction can be marked by に. A place where you turn often takes で.", scenes: [["まっすぐ行って、二つ目の交差点で右に曲がってください。銀行の隣に駅があります。", "Go straight, then turn right at the second intersection. The station is next to the bank."], ["郵便局は交番の前です。", "The post office is in front of the police box."]], contrast: "右に曲がる is turn right. 右にあります means something is on the right. The verb tells you whether to move or look.",
    drills: [q("Where do you turn?", "At the second intersection", ["At the station", "At the first intersection", "At the bank"], "二つ目 is second.", "まっすぐ行って、二つ目の交差点で右に曲がってください。"), q("Where is the station?", "Next to the bank", ["Across from the bank", "Behind the bank", "Inside the bank"], "隣 means next to.", "銀行の隣に駅があります。"), q("What does まっすぐ mean in directions?", "Straight ahead", ["Turn right", "Go back", "Cross the street"], "まっすぐ means follow a straight course."), q("Which way do you turn at the police box?", "Left", ["Right", "Straight", "Back"], "左に tells you which direction to turn.", "交番で左に曲がります。"), q("What is in front of the school?", "A bus stop", ["A station", "A bank", "A post office"], "学校の前に names what is in front of the school.", "学校の前にバス停があります。銀行は駅の隣です。")],
  },
  { id: "travel-plan", title: "Read a simple travel plan", outcome: "Combine departure time, transport and landmarks into an actionable plan.", kind: "reading", skill: "comprehension", refs: ["grammar:ni-iku", "grammar:made", "word:切符", "word:地下鉄", "word:旅行", "kanji:出", "kanji:入"],
    explanation: "Separate the starting place, departure time, transport and destination. A verb stem + に行く can describe purpose, as in 切符を買いに行きます. まで gives an endpoint in time or space.", scenes: [["八時に家を出ます。バスで駅まで行きます。駅で切符を買って、九時の電車に乗ります。", "I leave home at eight. I take a bus as far as the station. I buy a ticket there and take the nine o’clock train."], ["駅へ切符を買いに行きます。", "I go to the station to buy a ticket."]], contrast: "駅まで gives the end point of that leg. It does not necessarily describe the final destination of the whole trip.",
    drills: [q("When does the speaker leave home?", "Eight o’clock", ["Nine o’clock", "Eight thirty", "At noon"], "八時 is the time of 家を出ます.", "八時に家を出ます。バスで駅まで行きます。駅で切符を買って、九時の電車に乗ります。"), q("Where will the speaker buy the ticket?", "At the station", ["On the bus", "At home", "On the train"], "駅で tells where the buying happens.", "駅で切符を買って、九時の電車に乗ります。"), q("What is the purpose of 買いに行きます?", "To go to buy something", ["To travel after buying", "To buy a train", "To buy without going"], "買い is the stem, に introduces purpose."), q("Which transport covers the first journey after leaving home?", "A bicycle", ["A train", "A taxi", "A bus"], "The first leg is 自転車で; the train follows.", "七時に家を出ます。自転車で駅へ行きます。駅から電車に乗ります。"), q("What is the reason for going to the shop?", "To buy a map", ["To catch a bus", "To return a ticket", "To read a book"], "地図を買いに is the purpose.", "店へ地図を買いに行きます。それから、バスで山に行きます。")],
  },
]);

chapter("integrated", "Foundations in Practice", "Handle a short everyday exchange and use several clues together in a reading task.", [
  { id: "make-plans", title: "Invite someone and reach a plan", outcome: "Recognize a polite invitation and agree on an alternative.", kind: "application", skill: "contextual", refs: ["grammar:masen-ka", "grammar:mashou", "grammar:ga-but", "word:一緒", "word:今週"],
    explanation: "A polite verb ending ませんか can offer an invitation. ましょう suggests doing something together. A soft refusal can say 土曜日はちょっと…。 Propose another day or time after recognizing the refusal.", scenes: [["土曜日に映画を見ませんか。土曜日はちょっと…。日曜日はどうですか。いいですね。", "Would you like to see a movie on Saturday? Saturday is a little difficult. How about Sunday? Sounds good."], ["一緒に行きましょう。", "Let’s go together."]], contrast: "ません by itself negates the verb. With か in this invitation, ませんか offers a shared activity.",
    drills: [q("What is the speaker doing in 映画を見ませんか。?", "Inviting someone to see a film", ["Saying they did not see a film", "Asking for the cinema’s address", "Giving an order to watch a film"], "This ませんか asks whether the other person would like to join."), q("Which day do they finally agree on?", "Sunday", ["Saturday", "Friday", "Monday"], "日曜日 follows the soft refusal of Saturday.", "土曜日はちょっと…。日曜日はどうですか。いいですね。"), q("Which expresses ‘let’s go together’?", "一緒に行きましょう。", ["一緒に行きませんでした。", "一緒ではありません。", "一緒に行きますか。"], "ましょう makes the suggestion."), q("When will they meet?", "Sunday morning", ["Sunday afternoon", "Saturday morning", "Saturday evening"], "The morning suggestion is accepted.", "日曜日の午後はちょっと…。午前十時はどうですか。いいですね。"), q("Which is a suitable polite invitation to eat lunch together?", "一緒に食べませんか。", ["一緒に食べませんでした。", "一緒に食べてはいけません。", "一緒に食べないでください。"], "ませんか can invite someone to do an action together.")],
  },
  { id: "notices", title: "Read notices and find the exception", outcome: "Extract a schedule, an exception and an instruction from a simple notice.", kind: "reading", skill: "comprehension", refs: ["grammar:dake", "grammar:kara-reason", "grammar:made", "word:図書館", "word:休み", "kanji:休"],
    explanation: "Skim for the place, day, and time. Then look for words that modify the schedule, such as でも, だけ or 休み. Read instructions near the end of a notice; a different day may have a different rule.", scenes: [["図書館は月曜日から金曜日まで開いています。火曜日だけは午後三時に閉まります。本は入口の箱に返してください。", "The library is open Monday through Friday. On Tuesdays only, it closes at 3 p.m. Please return books to the box at the entrance."], ["土曜日は休みです。", "It is closed on Saturdays."]], contrast: "An opening range gives the normal pattern. 火曜日だけ tells you that Tuesday is an exception.",
    drills: [q("On which day does the library close at three?", "Tuesday", ["Monday", "Wednesday", "Friday"], "火曜日だけ restricts the special rule to Tuesday.", "図書館は月曜日から金曜日まで開いています。火曜日だけは午後三時に閉まります。"), q("Where should you return books?", "In the box at the entrance", ["At the desk upstairs", "At the station", "Inside your bag"], "入口の箱 specifies the location.", "本は入口の箱に返してください。"), q("Which word means ‘only’?", "だけ", ["まで", "ごろ", "また"], "だけ limits the scope."), q("What should you bring?", "Water", ["A map", "A ticket", "A book"], "持ってきてください requests that visitors bring water.", "日曜日は公園で会います。午前九時です。水を持ってきてください。雨の日は休みです。"), q("When can you visit the shop on Friday?", "At noon", ["At eight in the morning", "At six in the evening", "At nine in the evening"], "Friday closes at two, so noon fits.", "店は午前十時から午後五時までです。金曜日だけ午後二時に閉まります。")],
  },
  { id: "integrated-production", title: "Write a short message", outcome: "Produce a useful polite message and understand a related reply.", kind: "application", skill: "construction", refs: ["grammar:mae-ni", "grammar:ato-de", "word:電話", "word:手紙", "word:待つ", "kanji:話"],
    explanation: "A short message is enough if it gives time, place and action. State the agreed time first, mention any change, and end with a specific question or request. Use a polite ending for someone you do not know well.", scenes: [["午後二時に駅で会います。遅れます。そこで待ってください。", "We will meet at the station at 2 p.m. I will be late. Please wait there."], ["会う前に電話します。", "I’ll call before we meet."]], contrast: "前に describes something done beforehand. 後で describes something done afterwards. Put the event you are using as your reference before either expression.",
    drills: [w("Write ‘Please wait’ in Japanese using 待つ and ください。", "待ってください", "待つ takes 待って before ください.", { variants: ["まってください"] }), q("What is the request in the message?", "Wait at the station", ["Go to the library", "Buy a ticket", "Meet at school"], "そこで points back to 駅.", "午後二時に駅で会います。遅れます。そこで待ってください。"), q("What does 会う前に mean?", "Before meeting", ["After meeting", "While meeting", "Instead of meeting"], "前に marks the earlier action."), w("Write ‘Please open the window’ using 窓, 開ける, and ください。", "窓を開けてください", "開ける is ichidan, so use 開けて before ください.", { variants: ["まどをあけてください", "窓をあけてください", "まどを開けてください"] }), q("What will the sender do after lunch?", "Call", ["Go straight to the station", "Buy fruit", "Wait at the library"], "昼ごはんの後で modifies 電話します.", "昼ごはんの後で電話します。それから駅で会いましょう。")],
  },
]);

export const n5Chapters = chapters;

chapters.find(item => item.id === "integrated")!.lessons[0].blocks.push({
  kind: "listening", title: "Listen for the agreed plan", focus: "Which day and time do they settle on? Listen before opening the transcript.",
  japanese: "土曜日の午後はどうですか。土曜日はちょっと。日曜日の朝はどうですか。いいですね。十時に会いましょう。",
  audio: "土曜日の午後はどうですか。土曜日はちょっと。日曜日の朝はどうですか。いいですね。十時に会いましょう。",
  english: "How about Saturday afternoon? Saturday is a little difficult. How about Sunday morning? Sounds good. Let’s meet at ten.",
});

const finalPairs: [string, Drill][] = [
  ["hiragana", w("Write ‘mizu’ (water) using only hiragana.", "みず", "The two beats are み and ず.")],
  ["katakana", q("Which katakana word is ‘radio’?", "ラジオ", ["テレビ", "ホテル", "カメラ"], "ラジオ is radio.")],
  ["identity-desu", q("これは学生のノートです。 What does the sentence tell you?", "This is a student’s notebook", ["The student is here", "The notebook is at school", "The teacher wrote the notebook"], "学生の tells whose notebook it is.")],
  ["identity-questions", w("Add the question particle in あの人は日本語の先生です＿＿＿。", "か", "Use final か to ask the question politely.")],
  ["family", q("私の弟は学生です。 Which relative is a student?", "My younger brother", ["My older brother", "My younger sister", "My father"], "弟 (おとうと) means younger brother.")],
  ["possession", w("Fill 父＿＿＿時計 to say ‘my father’s watch’. ", "の", "の connects 父 with the watch.")],
  ["clock", q("What time should you arrive?", "Before 9 a.m.", ["Before 9 p.m.", "At half past nine", "Any time in the afternoon"], "午前九時の前に means before nine in the morning.", "午前九時の前に、学校に来てください。")],
  ["numbers", q("Which number is 九十二?", "92", ["29", "902", "192"], "Nine tens plus two is 92.")],
  ["existence", w("箱の中に鉛筆が＿＿＿。 Use the polite verb for inanimate existence.", "あります", "鉛筆 are inanimate, so use あります。")],
  ["location-reading", q("Where is the umbrella?", "Under the chair", ["On the desk", "In the bag", "Next to the door"], "いすの下 identifies the umbrella’s position.", "手紙はかばんの中にあります。傘はいすの下にあります。")],
  ["polite-present", w("Write the polite affirmative non-past of 買う。", "買います", "The polite stem of 買う is 買い.", { kana: ["かいます"] })],
  ["object-place", w("教室＿＿＿日本語を勉強します。 Fill the action location particle.", "で", "Use で to describe where the action happens.")],
  ["food-orders", q("What does 牛乳を二つください request?", "Two servings of milk", ["Two iced coffees", "Three glasses of water", "One carton of milk"], "牛乳 is milk, and 二つ is two.")],
  ["prices", q("All items together cost 二千百円. What will you pay?", "2,100 yen", ["2,010 yen", "1,200 yen", "210 yen"], "二千 plus 百 is 2,100 yen.")],
  ["i-adjectives", w("Give the plain non-past negative of 寒い。", "寒くない", "Replace the final い with くない.", { kana: ["さむくない"] })],
  ["na-adjectives", q("Which means ‘a lively town’?", "にぎやかな町", ["にぎやかく町", "にぎやかの町", "にぎやかです町"], "にぎやか uses な directly before a noun.")],
  ["polite-past", w("Write the polite affirmative past of 買う。", "買いました", "The stem 買い takes ました.", { kana: ["かいました"] })],
  ["past-reading", q("Where did the speaker shop?", "At the station shop", ["At the supermarket", "At the post office", "At the library"], "駅の店 is where the buying happened.", "スーパーへは行きませんでした。駅の店でパンを買いました。")],
  ["te-forms", w("Give the て-form of 待つ。", "待って", "A godan verb ending in つ forms って here.", { kana: ["まって"] })],
  ["te-requests", q("What is being requested?", "Do not open the door", ["Open the door", "May I open the door?", "Close the window"], "開けないでください is a request to refrain.", "このドアを開けないでください。")],
  ["destinations", w("空港＿＿＿行きます。 Supply a destination particle.", "に", "Both に and へ are acceptable movement particles.", { variants: ["へ"] })],
  ["directions", q("Where do you turn right?", "At the third intersection", ["At the first intersection", "At the second intersection", "At the station"], "三つ目 means the third one.", "駅を出てまっすぐ行きます。三つ目の交差点で右に曲がってください。")],
  ["make-plans", q("What does 一緒に昼ごはんを食べましょう propose?", "Having lunch together", ["Going home separately", "Buying lunch tomorrow", "Declining lunch"], "ましょう suggests the shared activity.")],
  ["notices", q("Which day is the museum closed?", "Monday", ["Tuesday", "Thursday", "Sunday"], "休み is the closed day in this notice.", "美術館は火曜日から日曜日まで開いています。月曜日は休みです。午後四時半までに入ってください。")],
];

export const n5Final = finalPairs.map(([id, drill], index) => {
  const lesson = chapters.flatMap(item => item.lessons).find(item => item.id === id)!;
  return drill({ objective: lesson.objectives[0], subject: lesson.questions[0].question.subject, level: "N5" }, "assessment", 10 + index);
});
