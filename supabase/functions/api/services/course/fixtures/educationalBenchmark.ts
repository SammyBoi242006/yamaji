import type { AssessmentIntent, MistakeCategory } from "../../../../_shared/education.ts";
import type { Skill } from "../../../../_shared/smart.ts";
import { courseById } from "../catalog.ts";
import type { EducationalContent } from "../courseEducation.ts";
import type { AnswerForm, AssessmentItem, AssessmentMedia, Distractor, KnownResponse } from "../education.ts";

const course = courseById("japanese-foundations", 5)!;
export const benchmark: EducationalContent = { objectives: [], assessments: [], audio: () => false };
const objectives: EducationalContent["objectives"][number][] = [];
benchmark.objectives = objectives;

type Context = { node: string; skill: Skill; intent: AssessmentIntent; outcome: string; prerequisites: string[]; demand: AssessmentItem["cognitiveDemand"] };
type Extras = { context?: string; media?: AssessmentMedia };
const ja = (text: string, script: AnswerForm["script"] = "japanese"): AnswerForm => ({ text, language: "ja", script });
const en = (text: string): AnswerForm => ({ text, language: "en", script: "latin" });
const number = (text: string): AnswerForm => ({ text, language: "number", script: "digits" });
const wrong = (text: string, mistake: MistakeCategory, explanation: string, semantic?: boolean): KnownResponse =>
  ({ text, mistake, explanation, verdict: "incorrect", semantic });
const partial = (text: string, explanation: string, mistake?: MistakeCategory): KnownResponse =>
  ({ text, verdict: "partial", semantic: true, explanation, mistake });

function base(name: string, location: Context, instruction: string, prompt: string, explanation: string, extras: Extras) {
  const { node, skill, intent, outcome, demand, prerequisites } = location;
  const section = course.chapters.find(chapter => chapter.lessons.some(item => item.id === node))!;
  const lesson = section.lessons.find(item => item.id === node)!;
  const concept = lesson.objectives[0].concept;
  const objective = "n5.objective." + name;
  objectives.push({ subject: lesson.questions[0].question.subject, objective: { id: objective, skill, outcome,
    curriculum: { course: course.id, version: course.version, level: "N5", section: section.id, unit: node, node },
    concepts: [concept], prerequisites, requiredEvidence: [intent],
    assessmentPolicy: demand <= 2 ? "recognition" : demand <= 3 ? "independent" : "contextual", remediation: [objective] } });
  return { id: "n5.benchmark." + name, version: 1, family: "n5.family." + node + "." + intent, objective, intent, concepts: [concept],
    prerequisites, secondarySkills: [], cognitiveDemand: demand, instruction, prompt, ...extras, hints: [],
    feedback: { explanation, remediation: [objective] },
    publication: { state: "draft" as const, provenance: "Original Yamaji Phase 4 benchmark material", license: "MIT",
      reviews: [], limitations: ["Independent linguistic and pedagogical review pending.",
        ...(extras.media ? ["Licensed, independently reviewed audio asset pending."] : [])] } };
}

function choice(name: string, location: Context, prompt: string, correct: string, explanation: string,
  wrong: [string, string][], category: Distractor["category"], mistake: MistakeCategory, extras: Extras = {}) {
  const distractors = wrong.map(([text, explanation], index) => ({ id: "d" + index, text, explanation, category, mistake }));
  benchmark.assessments.push({ ...base(name, location, extras.media ? "Play the audio, then choose one answer." : "Choose one answer.", prompt, explanation, extras),
    mode: "choice", correct: "key", options: [{ id: "key", text: correct }, ...distractors.map(({ id, text }) => ({ id, text }))], distractors });
}

type Text = Extract<AssessmentItem, { mode: "text" }>;
function typed(name: string, location: Context, instruction: string, prompt: string, forms: AnswerForm[], explanation: string,
  options: Extras & { known?: KnownResponse[]; normalization?: Text["normalization"]; fallback?: Text["fallback"]; constraints?: Text["constraints"] } = {}) {
  const { context, media, known = [], normalization = "strict", fallback = "closed", constraints = {} } = options;
  const [answer, ...alternatives] = forms;
  benchmark.assessments.push({ ...base(name, location, instruction, prompt, explanation, { context, media }), mode: "text", answer, alternatives,
    languages: [...new Set(forms.map(form => form.language))], scripts: [...new Set(forms.map(form => form.script))],
    known, normalization, fallback, constraints });
}
const purpose = (node: string, skill: Skill, intent: AssessmentIntent, demand: Context["demand"], outcome: string, ...prerequisites: string[]): Context =>
  ({ node, skill, intent, demand, outcome, prerequisites });
const media = (kind: AssessmentMedia["kind"], transcript: string, meaning: string): AssessmentMedia => ({ kind, required: true, transcript, meaning });

const me = purpose("hira-m-y", "reading", "visual_recognition", 2, "Identify め from a sound cue written in romaji.", "course:kana:hira-n-h");
choice("kana.me", me, "Which hiragana represents the sound ‘me’?", "め", "め represents me. Compare the loop and ending stroke with ぬ (nu).",
  [["ぬ", "ぬ represents nu and has a curl at the end."], ["の", "の represents no."], ["ね", "ね represents ne."]], "visual", "visual_confusion");
typed("kana.ne", purpose("hira-m-y", "reading", "kana_recall", 3, "Retrieve ね from a romaji cue.", "course:kana:hira-n-h"),
  "Type one hiragana character.", "Write the sound ‘ne’.", [ja("ね", "hiragana")], "ね represents ne. ぬ has the sound nu.",
  { known: [wrong("ぬ", "visual_confusion", "ぬ represents nu. Use ね for ne.")] });
choice("kana.shi", purpose("kata-s-t", "discrimination", "visual_recognition", 2, "Distinguish シ from look-alike katakana.", "course:kana:hira-n-h"),
  "Which katakana represents ‘shi’?", "シ", "The two short strokes of シ are to the left of the main stroke.",
  [["ツ", "ツ represents tsu. Its short strokes are above the main stroke."], ["ン", "ン represents the moraic nasal."], ["ソ", "ソ represents so."]], "visual", "visual_confusion");
choice("kana.voiced", purpose("hira-voiced", "discrimination", "visual_recognition", 2, "Distinguish initial ga from unvoiced ka.", "course:kana:hira-n-h"),
  "Which hiragana represents ‘ga’?", "が", "Add dakuten to か to change k to g.",
  [["か", "か has no dakuten and represents ka."], ["ぎ", "ぎ represents gi."]], "phonological", "voicing");
typed("kana.long", purpose("kata-combinations", "reading", "kana_recall", 3, "Preserve both long vowels in コーヒー.", "course:kana:kata-s-t"),
  "Write the loanword in katakana.", "Write ‘coffee’.", [ja("コーヒー", "katakana")], "The ー after コ and after ヒ lengthen both vowels.",
  { known: [wrong("コヒー", "vowel_length", "The vowel after コ must also be long."), wrong("コーヒ", "vowel_length", "The vowel after ヒ must also be long.")] });
typed("kana.small", purpose("hira-timing", "reading", "kana_recall", 3, "Use small ょ to spell one combined sound.", "course:kana:voicing"),
  "Write the sound in hiragana.", "Write ‘kyo’ as one combined sound.", [ja("きょ", "hiragana")], "Small ょ combines with き to represent kyo.",
  { known: [wrong("きよ", "small_kana", "Full-sized よ gives two separate sounds, ki and yo.")] });
typed("kana.gemination", purpose("hira-timing", "reading", "kana_recall", 3, "Preserve the doubled consonant in きって.", "course:kana:voicing"),
  "Write the word in hiragana.", "Write ‘kitte’ (postage stamp).", [ja("きって", "hiragana")], "Small っ gives the doubled consonant before て.",
  { known: [wrong("きて", "gemination", "Use small っ before て. きて can mean ‘come’ in the て form.")] });

const water = "course:n5:food-drinks";
const vocab = (skill: Skill, intent: AssessmentIntent, outcome: string) => purpose("food-drinks", skill, intent, 3, outcome, "grammar:o");
typed("vocab.water-meaning", vocab("meaning", "semantic_recall", "Supply the missing meaning, water, across Japanese and English."),
  "Give the missing word in Japanese or English.", "Complete the meaning ‘I drink water’.", [ja("水", "kanji"), ja("みず", "hiragana"), en("water")],
  "水（みず）means water. It is the thing the speaker drinks.", { context: "___ を飲みます。", normalization: "gloss", fallback: "uncertain" });
typed("vocab.water-recall", vocab("production", "vocabulary_production", "Retrieve the Japanese word for water."),
  "Write the Japanese word in kana or kanji.", "What is the Japanese word for water?", [ja("水", "kanji"), ja("みず", "hiragana")], "Water is 水（みず）.",
  { fallback: "uncertain", known: [partial("water", "Write みず in hiragana or use the kanji 水.", "orthography")] });
typed("vocab.water-kanji", vocab("spelling", "kanji_production", "Produce the kanji 水 from its reading."),
  "Write one kanji.", "Write the kanji for みず (water).", [ja("水", "kanji")], "水 is the kanji for water.",
  { known: [partial("みず", "The reading is correct. Write the kanji 水.", "orthography")] });
typed("vocab.water-reading", vocab("reading", "kanji_reading", "Retrieve the hiragana reading of standalone 水."),
  "Type the reading in hiragana.", "Read 水 when it means water on its own.", [ja("みず", "hiragana")],
  "Standalone 水 is read みず. In a word such as 水曜日 it has a different reading.",
  { known: [wrong("すい", "reading_confusion", "すい is a reading in compounds such as 水曜日. Write みず for standalone 水.")] });
choice("vocab.drink", purpose("food-drinks", "contextual", "semantic_recognition", 4, "Select a drink in a written order.", "grammar:o"),
  "Which option names the item the customer is ordering?", "Green tea", "お茶 means tea and commonly refers to green tea in this setting.",
  [["Water", "Water is 水."], ["Coffee", "Coffee is コーヒー."], ["Milk", "Milk is 牛乳 or ミルク."]], "semantic", "meaning_confusion",
  { context: "お茶をください。" });

const object = (intent: AssessmentIntent, demand: Context["demand"], outcome: string) => purpose("routine-object", "particle", intent, demand, outcome, "grammar:masu");
choice("grammar.object-choice", object("grammar_recognition", 2, "Identify the marker for a neutral direct object."),
  "In a neutral sentence, which particle explicitly marks the book as what you read?", "を", "本 is the direct object of 読みます. を explicitly marks that role.",
  [["に", "に can mark a destination or time. It does not mark the thing read here."], ["で", "で can mark the place where reading happens."],
    ["は", "は can make the book a topic. The prompt asks for the direct-object marker."]], "grammatical", "direct_object",
  { context: "本 ___ 読みます。" });
typed("grammar.object-typing", object("grammar_production", 3, "Supply を as the requested direct-object marker."),
  "Type the direct-object particle in hiragana.", "Complete the neutral sentence meaning ‘I drink water’.", [ja("を", "hiragana")],
  "水 is what is drunk, so を marks 水 as the direct object.", { context: "水 ___ 飲みます。",
    constraints: { construction: "neutral direct object" }, known: [wrong("に", "direct_object", "Use を for what you drink. In 学校に行きます, に marks the destination."),
      wrong("は", "direct_object", "水は can mark a topic, including a contrastive one. This blank asks for the explicit direct-object marker."),
      partial("object marker", "That describes the role. Type を to demonstrate Japanese particle recall.")] });
typed("grammar.past", purpose("past-mashita", "conjugation", "grammar_production", 3, "Form the polite past affirmative of 食べる.", "grammar:masu"),
  "Use the polite past affirmative form in Japanese.", "Change 食べる to the requested form.", [ja("食べました"), ja("たべました", "hiragana")],
  "食べ + ました gives the polite past affirmative.", { normalization: "sentence", constraints: { register: "polite", tense: "past", polarity: "affirmative" },
    known: [wrong("食べます", "tense", "ます is non-past. Use ました for a completed past action."),
      wrong("食べませんでした", "polarity", "ませんでした is past negative. The prompt asks for an affirmative form.", false),
      partial("食べた", "食べた is plain past affirmative. Use 食べました to meet the polite register requirement.", "register")] });
typed("grammar.negative", purpose("routine-masen", "conjugation", "grammar_production", 3, "Form the polite non-past negative of 飲む.", "grammar:masu"),
  "Write the polite non-past negative in Japanese.", "Change 飲む to the requested form.", [ja("飲みません"), ja("のみません", "hiragana")],
  "Use 飲み + ません for the polite non-past negative.", { normalization: "sentence", constraints: { register: "polite", tense: "nonpast", polarity: "negative" },
    known: [wrong("飲みます", "polarity", "飲みます is affirmative. Use ません for the negative.", false),
      wrong("飲みませんでした", "tense", "ませんでした is past negative. Use ません for non-past negative.")] });
choice("grammar.adjective", purpose("describe-na", "formation", "grammar_recognition", 2, "Identify a な-adjective ending in い.", "grammar:desu"),
  "Which adjective takes な directly before a noun?", "きれい", "きれい is a な-adjective. Say きれいな部屋.",
  [["大きい", "大きい can directly precede a noun as an い-adjective."], ["小さい", "小さい is an い-adjective."],
    ["新しい", "新しい is an い-adjective."]], "morphological", "adjective_class");
typed("grammar.correct-place", purpose("routine-mission", "particle", "grammar_production", 4, "Correct an action-location marker.", "grammar:de-place"),
  "Replace only the particle in brackets.", "Make ‘I read a book at the library’ using the action-location particle.",
  [ja("で", "hiragana")], "図書館 is where the reading takes place. で marks that action location.",
  { context: "図書館［に］本を読みます。", known: [wrong("に", "action_location", "Use で for where reading happens. に can mark a destination, as in 図書館に行きます.")] });
typed("grammar.destination", purpose("routine-company-motion", "particle", "grammar_production", 3, "Use either permitted motion particle.", "grammar:masu"),
  "Type one Japanese particle for the destination or direction.", "Complete ‘I go to school’.", [ja("に", "hiragana"), ja("へ", "hiragana")],
  "に marks the destination. へ marks direction and also fits this motion sentence.", { context: "学校 ___ 行きます。" });

const read = (node: string, outcome: string, prerequisite: string) => purpose(node, "comprehension", "reading_comprehension", 4, outcome, prerequisite);
choice("read.intro", read("intro-sentence", "Identify the speaker's role in a short introduction.", "course:n5:intro-greetings"),
  "Which role does Miki give?", "Student", "学生 names Miki's role after the introduction.",
  [["Teacher", "A teacher would be 先生."], ["Company employee", "A company employee would be 会社員."]], "semantic", "information_extraction",
  { context: "はじめまして。ミキです。学生です。" });
typed("read.schedule", read("time-schedule-mission", "Read the time of an activity in a daily schedule.", "course:n5:time-clock"),
  "Give the time in English, Japanese, or digits.", "When is the Japanese class?", [number("9"), en("nine"), en("9 am"), ja("九時"), ja("くじ", "hiragana")],
  "日本語のクラス is beside 九時 in the morning schedule.", { context: "午前の予定\n八時　朝ごはん\n九時　日本語のクラス", normalization: "gloss", fallback: "uncertain",
    known: [wrong("8", "time_extraction", "Eight is breakfast time. Find the row for 日本語のクラス.", false)] });
choice("read.shop", read("food-menu-reading", "Find the cheapest drink on a menu.", water), "Which listed drink is cheapest?", "Water",
  "水 is 100 yen. Both other drinks cost more.", [["Tea", "お茶 is 150 yen."], ["Coffee", "コーヒー is 200 yen."]],
  "contextual", "number_extraction", { context: "水　100円\nお茶　150円\nコーヒー　200円" });
choice("read.notice", read("travel-public", "Find the closed day in a shop notice.", "course:n5:time-weekdays"),
  "On which day is the shop closed?", "Tuesday", "火曜日 is Tuesday, and 休み means closed for the day in this notice.",
  [["Monday", "Monday is 月曜日."], ["Thursday", "Thursday is 木曜日."]], "semantic", "time_extraction",
  { context: "この店は火曜日が休みです。水曜日は午前十時に開きます。" });
choice("read.routine", read("past-diary", "Identify what happened after a meal.", "grammar:mashita"),
  "What did the writer do after breakfast?", "Read a newspaper", "The diary links 朝ごはんのあと, after breakfast, to 新聞を読みました.",
  [["Drank tea", "Tea was before breakfast."], ["Went to school", "School was later, at nine."]], "contextual", "information_extraction",
  { context: "きのうの朝、朝ごはんの前にお茶を飲みました。朝ごはんのあとで新聞を読みました。九時に学校に行きました。" });

const listen = (skill: Skill, intent: AssessmentIntent, outcome: string, prerequisite = water) =>
  purpose("review-listening", skill, intent, intent === "auditory_recognition" ? 2 : 4, outcome, prerequisite);
choice("listen.kana", listen("auditoryRecognition", "auditory_recognition", "Identify the vowel /a/ from audio.", "course:kana:hira-a-k"),
  "Which hiragana did you hear?", "あ", "あ represents the vowel in the recording.",
  [["お", "お represents o."], ["え", "え represents e."], ["い", "い represents i."]], "phonological", "sound_discrimination",
  { media: media("audio-recognition", "あ", "The vowel a") });
choice("listen.word", listen("listeningComprehension", "listening_comprehension", "Recognise a spoken drink name."),
  "Which drink did you hear?", "Water", "The spoken word is みず, ‘water’.",
  [["Tea", "Tea would be お茶."], ["Milk", "Milk would be 牛乳 or ミルク."]], "semantic", "meaning_confusion", { media: media("audio-meaning", "水", "Water") });
choice("listen.written", listen("auditoryRecognition", "auditory_recognition", "Match a heard word to its written form.", "smart:word:gakkou"),
  "Choose the written form of the word you heard.", "きって", "A held consonant before て corresponds to small っ in きって.",
  [["きて", "きて has no held consonant before て."], ["きつて", "A full-sized つ has its own vowel."]], "phonological", "gemination",
  { media: media("word-recognition", "切手", "Postage stamp") });
typed("listen.sentence", listen("listeningComprehension", "listening_comprehension", "Identify the object in a spoken sentence."),
  "Answer in English or Japanese.", "What does the speaker drink?", [ja("水", "kanji"), ja("みず", "hiragana"), en("water")],
  "Listen for みず before を. It names what the speaker drinks.", { media: media("listening", "水を飲みます。", "I drink water."), normalization: "gloss", fallback: "uncertain" });
typed("listen.number", listen("listeningComprehension", "listening_comprehension", "Extract an amount in yen from audio.", "course:n5:time-large-numbers"),
  "Give the price in digits, English, or Japanese.", "How many yen does the item cost?",
  [number("300"), en("three hundred"), ja("三百円"), ja("さんびゃくえん", "hiragana")], "三百円（さんびゃくえん）is 300 yen.",
  { media: media("practical-listening", "これは三百円です。", "This costs 300 yen."), normalization: "gloss", fallback: "uncertain",
    known: [wrong("30", "number_extraction", "Listen for びゃく after さん. 三十 is thirty.", false)] });
choice("listen.dialogue", listen("listeningComprehension", "listening_comprehension", "Distinguish what a café customer orders from what is offered."),
  "What does the customer actually order?", "Coffee", "The customer says コーヒーをください. The other drink is offered by the server.",
  [["Tea", "Tea is mentioned by the server."], ["Water", "Neither speaker orders water."]], "contextual", "dialogue_extraction",
  { media: { ...media("dialogue-listening", "お茶はいかがですか。コーヒーをください。", "Would you like tea? Coffee, please."),
    lines: [{ id: "staff", speaker: "Staff", transcript: "お茶はいかがですか。", translation: "Would you like tea?" },
      { id: "customer", speaker: "Customer", transcript: "コーヒーをください。", translation: "Coffee, please." }] } });
typed("listen.dictation", listen("dictation", "dictation", "Transcribe a short affirmative Japanese sentence."),
  "Listen and transcribe the sentence in Japanese.", "Type what you hear.", [ja("水を飲みます。"), ja("みずをのみます", "hiragana")],
  "The sentence is 水を飲みます. を is part of the transcription.",
  { media: media("dictation", "水を飲みます。", "I drink water."), normalization: "sentence", fallback: "uncertain",
    known: [partial("I drink water.", "You identified the meaning. Dictation asks for the Japanese wording.", "orthography"),
      partial("I drink water", "You identified the meaning. Dictation asks for the Japanese wording.", "orthography"),
      wrong("水を飲みません", "polarity", "The audio ends in ます. ません changes the meaning to a negative.", false)] });

const sentence = purpose("routine-mission", "construction", "sentence_production", 4, "Produce a polite affirmative sentence meaning ‘I drink water’.", "grammar:o", "grammar:masu");
typed("produce.water", sentence, "Write one complete Japanese sentence in polite form.", "Say ‘I drink water’. The speaker is already clear.",
  [ja("水を飲みます。"), ja("みずをのみます", "hiragana"), ja("私は水を飲みます"), ja("わたしはみずをのみます", "hiragana")],
  "Use 水を飲みます. Add 私は when you need to identify the speaker. Here it can be omitted.",
  { normalization: "sentence", fallback: "uncertain", constraints: { register: "polite", tense: "nonpast", polarity: "affirmative", construction: "explicit direct object", meaning: "I drink water." },
    known: [partial("水を飲む", "The meaning fits. Use 飲みます for the requested polite register.", "register"),
      partial("水飲みます", "This can occur in casual speech. Include を in this exercise to demonstrate explicit object marking.", "missing_component"),
      wrong("水を飲みません", "polarity", "飲みません is negative. Use 飲みます for the affirmative.", false),
      wrong("水を飲みました", "tense", "飲みました is past. Use 飲みます for this non-past sentence.")] });
typed("produce.order", purpose("food-order", "construction", "practical_response", 5, "Politely request water from café staff.", water),
  "Write a polite request in Japanese.", "Ask a café server for water.", [ja("水をください。"), ja("みずをください", "hiragana"), ja("お水をお願いします"),
    ja("お水をください"), ja("水をお願いします")], "をください and をお願いします both work in this café request.",
  { normalization: "sentence", fallback: "uncertain", constraints: { register: "polite", meaning: "Request drinking water from a server." },
    known: [partial("水", "You named the drink. Add a polite request such as をください.", "incomplete_expression")] });
typed("produce.ordering", purpose("routine-mission", "construction", "sentence_production", 4, "Place a time phrase naturally while preserving the object.", "grammar:o"),
  "Write one polite Japanese sentence using 毎朝.", "Say ‘I drink water every morning’.",
  [ja("毎朝、水を飲みます。"), ja("毎朝水を飲みます"), ja("私は毎朝水を飲みます"), ja("まいあさ、みずをのみます", "hiragana")],
  "毎朝 sets the time. 水を marks what is drunk, and 飲みます states what you do.",
  { normalization: "sentence", fallback: "uncertain", constraints: { register: "polite", meaning: "Drinking water every morning." } });

const pair = purpose("food-drinks", "association", "semantic_recognition", 2, "Match drink labels with their English meanings.", "grammar:o");
benchmark.assessments.push({ ...base("vocab.match", pair, "Pair each label with its meaning.", "Match the three drink labels.",
  "水 means water, お茶 means tea, and 牛乳 means milk.", {}), mode: "matching", slots: ["水", "お茶", "牛乳"], tiles: ["Tea", "Milk", "Water"], sequence: ["2", "0", "1"] });
benchmark.assessments.push({ ...base("produce.tiles", { ...sentence, intent: "sentence_ordering", outcome: "Assemble the taught object pattern using tiles." },
  "Put the tiles in order.", "Build the neutral polite sentence ‘I drink water’.",
  "Put the object before を and end with 飲みます.", {}), mode: "ordering", tiles: ["飲みます", "を", "水"], sequence: ["2", "1", "0"] });
