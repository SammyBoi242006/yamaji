import type { LearningLevel, LearningSubject } from "../../../_shared/learning.ts";
import type { Skill, SmartPreferences, SmartQuestion } from "../../../_shared/smart.ts";
import { makeLearningDeck, type LearningMaterial } from "../learningDeck.ts";
import { type SmartCandidate, type TextPolicy, readingForm } from "./evaluation.ts";

const text = (question: Omit<SmartQuestion, "input" | "version">, policy: Omit<TextPolicy, "format">, hints: string[], remediationFor?: string): SmartCandidate => ({
  question: { ...question, version: 1, input: "text" }, policy: { ...policy, format: "text" }, hints, source: "authored", remediationFor,
});
const clue = (concept: string, title: string, skill: Skill, prompt: string, instruction: string, difficulty: SmartQuestion["difficulty"] = 3, subject: LearningSubject = "Grammar", level: LearningLevel = "N5") => ({
  concept, title, skill, prompt, instruction, difficulty, subject, level, template: `smart:${concept}:${skill}`,
});
const flexible = "Complete the blank in Japanese or give the equivalent meaning in English.";
const japanese = "Use the Japanese form requested below.";
const read = "Enter the reading in kana or romaji.";

export const authored: SmartCandidate[] = [
  text(clue("smart:verb:eat", "食べる", "conjugation", "毎朝パンを＿＿＿。", flexible), {
    answer: "食べます", reading: "たべます", kana: ["たべます"], english: ["eat", "have bread"], allowRomaji: true,
    incorrect: [{ text: "drink", error: "WRONG_WORD_SENSE" }, { text: "sleep", error: "WRONG_WORD_SENSE" }, { text: "ate", error: "TENSE_ERROR" },
      { text: "食べました", error: "TENSE_ERROR" }, { text: "食べません", error: "NEGATION_ERROR" }],
    evidence: { semantic: "contextual", japanese: "conjugation", kana: "conjugation" }, explanation: "毎朝 marks a daily habit. 食べます (たべます) means ‘eat’ in this affirmative non-past sentence.",
  }, ["Think about what you do with bread.", "毎朝 means ‘every morning.’", "The polite Japanese expression ends in ます."]),
  text(clue("smart:verb:watch", "見る", "conjugation", "昨日、映画を＿＿＿。", flexible), {
    answer: "見ました", reading: "みました", kana: ["みました"], japanese: ["観ました", "見た", "観た"], english: ["watched", "saw", "viewed", "watched it", "saw it"], allowRomaji: true,
    incorrect: [{ text: "watch", error: "TENSE_ERROR" }, { text: "see", error: "TENSE_ERROR" }, { text: "見ます", error: "TENSE_ERROR" }, { text: "見ませんでした", error: "NEGATION_ERROR" }],
    evidence: { semantic: "contextual", japanese: "conjugation", kana: "conjugation" }, explanation: "昨日 means ‘yesterday.’ Use a past affirmative form such as 見ました (みました), meaning ‘watched’ or ‘saw.’",
  }, ["What do you do with a film?", "Check 昨日 for the time of the action.", "The polite past ends in ました."]),
  text(clue("smart:adjective:fun", "楽しい", "contextual", "日本語を勉強することは＿＿＿です。", flexible), {
    answer: "楽しい", reading: "たのしい", kana: ["たのしい"], english: ["fun", "enjoyable", "a lot of fun", "a pleasure"], allowRomaji: true,
    incorrect: [{ text: "boring", error: "WRONG_WORD_SENSE" }, { text: "delicious", error: "WRONG_WORD_SENSE" }],
    evidence: { semantic: "contextual", japanese: "production", kana: "production" }, explanation: "楽しい (たのしい) means ‘fun’ or ‘enjoyable’ when describing an activity.",
  }, ["Describe how the activity feels.", "It expresses enjoyment.", "The Japanese adjective ends in しい."]),
  text(clue("smart:particle:destination", "に・へ · destination", "particle", "学校＿＿＿行きます。", "Enter a Japanese particle that marks the destination.", 2), {
    answer: "に", japanese: ["へ"], evidence: { japanese: "particle" }, explanation: "Both に and へ can mark the destination or direction of 行く here.",
    correction: "学校に行きます。— I go to school. 学校で勉強します。— I study at school.",
  }, ["What role does 学校 play?", "行きます is a movement verb.", "The blank marks a destination, where the action is directed."]),
  text(clue("smart:particle:action", "で · location", "particle", "図書館＿＿＿本を読みます。", "Enter the Japanese particle marking where the action happens.", 2), {
    answer: "で", evidence: { japanese: "particle" }, explanation: "で marks where the action of reading takes place. に and へ can mark a destination with 行く.",
    correction: "図書館で本を読みます。— I read at the library. 図書館に行きます。— I go to the library.",
  }, ["Which word is the action?", "The sentence says where reading happens.", "Compare this with a movement sentence using に."]),
  text(clue("smart:verb:polite-past", "食べる · polite past", "conjugation", "Write the polite affirmative past of 食べる。", japanese), {
    answer: "食べました", reading: "たべました", kana: ["たべました"], evidence: { japanese: "conjugation", kana: "conjugation" },
    incorrect: [{ text: "食べます", error: "TENSE_ERROR" }, { text: "食べませんでした", error: "NEGATION_ERROR" }, { text: "食べた", error: "POLITENESS_ERROR" }],
    explanation: "食べる is an ichidan verb. Attach ました to the stem 食べ for the polite affirmative past.",
  }, ["Find the stem of 食べる.", "Drop the final る.", "Attach the polite past ending ました."]),
  text(clue("smart:adjective:past", "楽しい · past", "conjugation", "Write the plain affirmative past of 楽しい。", japanese, 3, "Grammar", "N4"), {
    answer: "楽しかった", reading: "たのしかった", kana: ["たのしかった"], evidence: { japanese: "conjugation", kana: "conjugation" },
    incorrect: [{ text: "楽しい", error: "TENSE_ERROR" }, { text: "楽しくなかった", error: "NEGATION_ERROR" }],
    explanation: "Replace the final い of an い-adjective with かった to form its plain affirmative past.",
  }, ["Identify the adjective class.", "Drop the final い.", "Use the ending かった."]),
  text(clue("smart:word:gakkou", "学校", "reading", "What is the reading of 学校 in 学校に行きます。", read, 3, "Kanji"), {
    answer: "がっこう", kana: ["がっこう"], allowRomaji: true, evidence: { kana: "reading" }, explanation: "学校 is がっこう. The small っ adds a consonant beat before こ.",
  }, ["The word means ‘school.’", "It begins with が.", "There is a small っ before こ."]),
  text(clue("smart:contrast:sokuon", "Small っ", "reading", "Which reading has a consonant beat? Type the reading of 切手 (postage stamp).", read, 2, "Vocabulary"), {
    answer: "きって", kana: ["きって"], allowRomaji: true, evidence: { kana: "reading" }, explanation: "切手 is きって. Compare 来て (きて), which has no small っ.",
  }, ["Compare 来て and 切手.", "The reading starts with き.", "Use small っ before て."], "SMALL_TSU_ERROR"),
  text(clue("smart:contrast:particle", "Destination and place of action", "particle", "Complete 学校＿＿＿勉強します。", "Enter the Japanese particle that marks where studying takes place.", 2), {
    answer: "で", evidence: { japanese: "particle" }, explanation: "学校で勉強します means ‘I study at school.’ Contrast 学校に行きます, which describes movement to the school.",
  }, ["Is there movement in this sentence?", "勉強します is the action.", "Mark the place where it happens."], "PARTICLE_ERROR"),
  text(clue("smart:contrast:tense", "Polite past · tense", "conjugation", "昨夜、音楽を聞く → write the polite affirmative past of 聞く。", japanese, 2), {
    answer: "聞きました", kana: ["ききました"], evidence: { japanese: "conjugation", kana: "conjugation" },
    incorrect: [{ text: "聞きます", error: "TENSE_ERROR" }], explanation: "昨夜 means ‘last night.’ The polite affirmative past of 聞く is 聞きました.",
  }, ["Check the time expression.", "聞く takes the stem 聞き.", "Use the polite past ending."], "TENSE_ERROR"),
];

// A small curated prerequisite graph. Edges only connect exercises in this bank.
authored.find(item => item.question.concept === "smart:verb:polite-past")!.prerequisites = ["smart:verb:eat"];
authored.find(item => item.question.concept === "smart:adjective:past")!.prerequisites = ["smart:adjective:fun"];
authored.find(item => item.question.concept === "smart:particle:destination")!.contrast = [
  { answer: "で", concept: "smart:particle:action", error: "PARTICLE_ERROR" },
];
authored.find(item => item.question.concept === "smart:particle:action")!.contrast = [
  { answer: "に", concept: "smart:particle:destination", error: "PARTICLE_ERROR" },
  { answer: "へ", concept: "smart:particle:destination", error: "PARTICLE_ERROR" },
];

export const candidateKey = (candidate: SmartCandidate) => `${candidate.question.concept}:${candidate.question.skill}:${candidate.question.template}`;

const associated: SmartCandidate[] = ([
  ["kanji:人", "人", "Which character means ‘person’? Compare 人 and 入.", "人", ["入", "八"], "人 means person. 入 means enter.", "kanji:入"],
  ["kanji:土", "土", "Which character means ‘earth’? Compare 土 and 士.", "土", ["士", "工"], "土 means earth, with the longer line at the bottom. 士 is a different character.", "kanji:士"],
] as const).map(([concept, title, prompt, answer, wrong, explanation, confused]) => ({
  question: { ...clue(concept, title, "discrimination", prompt, "Choose one character.", 3, "Kanji"), version: 1, input: "choice", options: [...wrong, answer].map((text, i) => ({ id: String(i), text })) },
  policy: { format: "choice", options: [...wrong, answer], correct: String(wrong.length), explanation },
  hints: ["Compare the shape and direction of each stroke.", "Look at the two most similar choices."], source: "authored",
  contrast: [{ answer: wrong[0], error: "KANJI_VISUAL_CONFUSION", concept: confused }],
}));

const extraContexts: SmartCandidate[] = [
  text(clue("kanji:生", "生 · 学生", "reading", "Enter the reading of 生 in 学生（student）。", read, 3, "Kanji"), {
    answer: "せい", kana: ["せい"], allowRomaji: true, evidence: { kana: "reading" }, explanation: "生 is せい in 学生 (がくせい). Use the reading for this word.",
  }, ["Think of the full reading of the word 学生.", "The sound after がく is the one you need."]),
  text(clue("smart:word:teacher", "先生", "production", "Give the Japanese classroom title for ‘teacher.’", "Use Japanese. Kana and kanji are accepted.", 4, "Vocabulary"), {
    answer: "先生", reading: "せんせい", kana: ["せんせい"], allowRomaji: true, evidence: { japanese: "production", kana: "production" },
    explanation: "先生 (せんせい) is used as a title for a teacher. 教師 describes the profession.",
  }, ["Think of how a student addresses a teacher.", "The reading begins with せん."]),
  text(clue("smart:context:empty", "空いています", "contextual", "In この席は空いています, what does 空いています mean?", "Give an English equivalent in this context.", 3, "Vocabulary", "N4"), {
    answer: "Vacant", reading: "あいています", english: ["vacant", "free", "available", "unoccupied", "empty", "is available", "is vacant"],
    incorrect: [{ text: "busy", error: "WRONG_WORD_SENSE" }, { text: "open for business", error: "WRONG_WORD_SENSE" }], evidence: { semantic: "contextual" },
    explanation: "With a seat as the subject, 空いています means that the seat is free or unoccupied.",
  }, ["The subject is a seat, この席.", "Think about whether someone is sitting there."]),
  text(clue("smart:grammar:experience", "〜たことがある", "formation", "Complete the expression ‘I have climbed Mt. Fuji before’: 富士山に登った＿＿＿あります。", "Enter the missing Japanese expression.", 3, "Grammar", "N4"), {
    answer: "ことが", evidence: { japanese: "formation" }, explanation: "The past verb form + ことがある expresses a past experience: 富士山に登ったことがあります。",
  }, ["Use the structure for past experience.", "A nominalized experience is marked by が before あります."]),
  text(clue("smart:correction:answer", "Particles · sentence correction", "construction", "Correct 学校で行きます。 to mean ‘I go to school.’", "Enter the full Japanese sentence.", 4, "Grammar"), {
    answer: "学校に行きます", japanese: ["学校へ行きます"], evidence: { japanese: "construction" },
    incorrect: [{ text: "学校で行きます", error: "PARTICLE_ERROR" }], explanation: "For a destination with 行きます, use に or へ. で commonly marks where an action happens.",
  }, ["The problem is the particle after 学校.", "行きます makes 学校 the destination."]),
  text(clue("smart:contrast:enter", "入 · enter", "spelling", "Type the kanji meaning ‘enter’, contrasting it with 人。", "Enter one kanji.", 2, "Kanji"), {
    answer: "入", evidence: { japanese: "spelling" }, incorrect: [{ text: "人", error: "KANJI_VISUAL_CONFUSION" }],
    explanation: "入 means ‘enter’. 人 means ‘person’. Compare how the strokes meet at the top.",
  }, ["Compare the stroke intersection of 人 and 入."], "KANJI_VISUAL_CONFUSION"),
];

const skillOf = { kanjiMeaning: "recognition", kanjiReading: "reading", vocabulary: "recognition", reverseVocabulary: "recognition", fillBlank: "particle", sentenceOrder: "construction", grammar: "recognition", reading: "comprehension", radical: "association" } as const;

export function buildCandidates(material: LearningMaterial[], preferences: SmartPreferences, profileLevels: LearningLevel[]) {
  const subjects = preferences.subjects;
  const generated = makeLearningDeck({ mode: "practice", levels: profileLevels, subjects, count: 75 }, material);
  const existing = (generated?.questions ?? []).flatMap((question, i): SmartCandidate[] => {
    const policy = generated?.checks[i];
    if (!policy || (question.type === "fillBlank" && question.level === "N5" && question.prompt.includes("学校"))) return [];
    const skill = question.type === "fillBlank" && question.level !== "N5" ? "contextual" : skillOf[question.type];
    const prompt = question.passage ? { context: question.passage } : {};
    return [{
      question: { ...prompt, template: `catalog:${question.type}`, version: 1, concept: question.itemKey, title: question.term, level: question.level, subject: question.subject,
        skill, prompt: question.prompt, difficulty: question.type === "reading" ? 5 : question.format === "order" ? 4 : question.format === "kana" ? 2 : 1,
        input: question.format === "kana" ? "text" : question.format,
        options: question.format === "kana" ? undefined : question.options,
        instruction: question.format === "kana" ? read : question.format === "order" ? "Arrange the parts in order." : "Choose one answer." },
      policy: policy.format === "kana" ? { format: "text", answer: policy.answer, kana: policy.accepted, allowRomaji: true, evidence: { kana: "reading" }, explanation: policy.explanation } : policy,
      source: question.passage || question.format === "order" || question.type === "fillBlank" ? "authored" : "catalog",
      hints: question.passage ? ["Find the sentence in the passage that relates to the question."] : [],
    }];
  });
  const forms = material.slice(0, 170).flatMap(row => {
    const variants: SmartCandidate[] = [];
    const gl = [...new Set(row.glosses.flatMap(value => value.split(/\s*;\s*/u)).filter(Boolean))];
    if (["Kanji", "Vocabulary"].includes(row.subject) && gl.length && preferences.answerPreference !== "japanese") variants.push({
      ...text(clue(row.item_key, row.term, "meaning", `Give a meaning of ${row.term}.`, "Enter an English meaning.", 2, row.subject, row.level), {
        answer: gl[0], english: gl, evidence: { semantic: "meaning" }, allowGlossArticles: true,
        explanation: `${row.term} can mean ${gl.slice(0, 4).join("; ")}.`,
      }, ["Think of a short dictionary meaning rather than a complete sentence."]), source: "catalog",
    });
    const support = row.reading || row.kun_readings[0] || row.on_readings[0];
    if (variants[0]?.question.skill === "meaning" && support && support !== row.term) variants[0].question.support = readingForm(support);
    if (row.subject === "Vocabulary" && row.reading && row.term !== row.reading) {
      variants.push({ ...text(clue(row.item_key, row.term, "reading", `Enter the reading of ${row.term}.`, read, 2, row.subject, row.level), {
        answer: row.reading, kana: [row.reading], allowRomaji: true, evidence: { kana: "reading" }, explanation: `${row.term} is read ${row.reading}.`,
      }, ["Say the word before entering its reading."]), source: "catalog" });
      if (gl.length) variants.push({ ...text(clue(row.item_key, row.term, "spelling", `Write ${row.reading} in kanji. It means “${gl[0]}”.`, "Enter the Japanese spelling with kanji.", 4, row.subject, row.level), {
        answer: row.term, reading: row.reading, kana: [row.reading], allowRomaji: true, evidence: { japanese: "spelling" }, explanation: `The spelling for this meaning is ${row.term} (${row.reading}).`,
      }, ["Recall the characters associated with this meaning."]), source: "catalog" });
    }
    if (row.subject === "Kanji") for (const [skill, name, values, other] of [
      ["onReading", "on’yomi", row.on_readings, row.kun_readings], ["kunReading", "kun’yomi", row.kun_readings, row.on_readings],
    ] as const) {
      const accepted = [...new Set(values.map(readingForm))].filter(Boolean);
      if (!accepted.length) continue;
      variants.push({ ...text(clue(row.item_key, row.term, skill, `Give an ${name} reading for ${row.term}.`, read, 2, row.subject, row.level), {
        answer: accepted[0], kana: accepted, allowRomaji: true, evidence: { kana: skill },
        incorrect: other.map(readingForm).filter(value => !accepted.includes(value)).map(value => ({ text: value, error: "ONYOMI_KUNYOMI_CONFUSION" })),
        explanation: `${name} readings of ${row.term} include ${accepted.join("、")}.`,
      }, ["Pay attention to which reading category the prompt asks for."]), source: "catalog" });
    }
    return variants;
  });
  const available = [...authored, ...associated, ...extraContexts, ...forms, ...existing].filter(({ question }) => profileLevels.includes(question.level) && subjects.includes(question.subject));
  return [...new Map(available.map(candidate => [candidateKey(candidate), candidate])).values()];
}
