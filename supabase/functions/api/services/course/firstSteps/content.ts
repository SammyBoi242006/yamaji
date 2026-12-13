import type { ContextIllustration, LessonBlock, LessonKind } from "../../../../_shared/course.ts";
import type { Skill } from "../../../../_shared/smart.ts";
import type { AnswerForm, AssessmentItem, KnownResponse, Publication } from "../education.ts";

export const kana = { あ: "a", い: "i", う: "u", え: "e", お: "o", か: "ka", き: "ki", く: "ku", け: "ke", こ: "ko" } as const;
export type Kana = keyof typeof kana;
type Word = { reading: string; meanings: string[]; concept: string; note: string };
export const words = {
  あい: { reading: "ai", meanings: ["love"], concept: "course:n5:first-steps:love", note: "Two sounds, あ and い. This is one meaning of あい." },
  いえ: { reading: "ie", meanings: ["house", "home", "a house", "a home"], concept: "word:家", note: "The place you live. Keep い and え as two sounds." },
  うえ: { reading: "ue", meanings: ["above", "on top", "upper part", "upstairs"], concept: "word:上", note: "Picture a cup on top of a table. The cup is above the table." },
  え: { reading: "e", meanings: ["picture", "drawing", "illustration", "painting"], concept: "word:絵", note: "A single hiragana character can represent the whole pronunciation of a word." },
  あお: { reading: "ao", meanings: ["blue"], concept: "word:青", note: "This is the noun for the colour blue." },
  かお: { reading: "kao", meanings: ["face", "a face"], concept: "course:n5:first-steps:face", note: "Look at a person’s eyes, nose and mouth together. That is their face." },
  こえ: { reading: "koe", meanings: ["voice", "a voice"], concept: "word:声", note: "Think of the sound you hear when someone speaks." },
  いけ: { reading: "ike", meanings: ["pond", "a pond"], concept: "word:池", note: "Think of a small body of still water in a park." },
  えき: { reading: "eki", meanings: ["station", "train station", "railway station", "a train station"], concept: "word:駅", note: "This is a place where you get on or off a train." },
  あき: { reading: "aki", meanings: ["autumn", "fall"], concept: "word:秋", note: "In autumn, many leaves turn yellow, orange and red." },
  ここ: { reading: "koko", meanings: ["here", "this place"], concept: "word:ここ", note: "Use this when pointing out the place near you where you are speaking." },
} satisfies Record<string, Word>;
export type WordKey = keyof typeof words;
export const vowelKana: Kana[] = ["あ", "い", "う", "え", "お"];
export const kKana: Kana[] = ["か", "き", "く", "け", "こ"];
export const kanaConcept = (glyph: Kana) => "course:kana:hiragana:" + kana[glyph];
export const kanaOf = (text: string) => [...new Set([...text].filter((char): char is Kana => Object.hasOwn(kana, char)))];
export const pronunciation = (script: string) => ({ source: "device", script, language: "ja-JP" } as const);
export const soundId = (glyph: Kana) => "n5.first-steps.kana." + kana[glyph];
export const wordId = (word: WordKey) => "n5.first-steps.word." + words[word].reading;
export const draftReview: Publication = {
  state: "draft", provenance: "Yamaji Phase 5 specification and in-repository authoring", license: "MIT", reviews: [],
  limitations: ["Independent Japanese-language and pedagogical review pending."],
};

export const audioManifest = [
  ...[...vowelKana, ...kKana].map(glyph => ({ id: soundId(glyph), japanese: glyph, reading: kana[glyph], concept: kanaConcept(glyph), context: "isolated-kana" })),
  ...(Object.keys(words) as WordKey[]).map(word => ({ id: wordId(word), japanese: word, reading: words[word].reading, concept: words[word].concept, context: "natural-word" })),
].map(entry => ({ ...entry, version: 1, provider: "Device Japanese speech for preview", source: "pending_recording",
  durationMs: null, pronunciationReview: "pending", license: null, offline: false } as const));

export type Authored = AssessmentItem & { skill: Skill; teachingWords: string[]; glyphs: string[]; previewRequiresRecording?: boolean;
  part?: string; illustration?: ContextIllustration };
export type FirstStepsLesson = {
  id: string; title: string; kind: LessonKind; minutes: number; outcome: string;
  introduces: string[]; introducesWords: string[]; blocks: LessonBlock[];
  items: Authored[]; core: number[]; before?: Authored[];
};

type Common = Pick<Authored, "skill" | "glyphs" | "teachingWords" | "concepts" | "intent">;
const base = (prefix: string, number: number, intent: Common, instruction: string, prompt: string, explanation: string,
  cognitiveDemand: 2 | 3 | 4 = 2) => ({
  id: prefix.toLowerCase() + "-q" + String(number).padStart(2, "0"), version: 1,
  family: ["n5.first-steps", intent.intent, ...intent.concepts.map(concept => Array.from(concept.split(":").at(-1)!, char =>
    char.codePointAt(0)!.toString(16)).join("-"))].join("."),
  objective: "", prerequisites: [], ...intent, secondarySkills: [], instruction, prompt, cognitiveDemand,
  feedback: { explanation, remediation: [] }, hints: [], publication: draftReview,
});

function choose(prefix: string, number: number, intent: Common, prompt: string, answer: string, choices: string[], explanation: string,
  contrast: (selected: string) => string, media?: Authored["media"], concept?: (selected: string) => string | undefined): Authored {
  const options = choices.map((text, index) => ({ id: "opt-" + index, text }));
  const correct = options.find(option => option.text === answer)!.id;
  return { ...base(prefix, number, intent, media ? "Play the audio, then select one answer." : "Choose one answer.", prompt, explanation),
    mode: "choice", options, correct, media,
    distractors: options.filter(option => option.id !== correct).map(option => ({ ...option,
      category: media ? "phonological" : intent.teachingWords.length ? "semantic" : "visual",
      mistake: media ? "sound_discrimination" : intent.teachingWords.length ? "meaning_confusion" : "visual_confusion",
      explanation: contrast(option.text), concept: concept?.(option.text) })),
  };
}

export function kanaChoice(prefix: string, number: number, direction: "glyph" | "reading" | "audio", glyph: Kana, choices: string[], prompt?: string): Authored {
  const sound = kana[glyph];
  const heard = direction === "audio";
  const reading = direction === "reading";
  const bySound = (value: string) => (Object.keys(kana) as Kana[]).find(key => kana[key] === value)!;
  const describe = (option: string) => {
    const selected = reading ? bySound(option) : option as Kana;
    if (sound === "a" && selected === "い") return "い represents i. The sound a is written あ. Listen to both sounds again.";
    if (sound === "i" && selected === "う") return "う represents u. The sound i is written い.";
    if (glyph === "か" && selected === "あ") return "あ represents a. か begins with the k sound, making ka.";
    if (glyph === "く" && selected === "き") return "き is ki. く is ku. The vowel sound changes the character.";
    const lead = selected + " represents " + kana[selected] + ". " + glyph + " represents " + sound + ".";
    return kana[selected].length !== sound.length && kana[selected].at(-1) === sound.at(-1)
      ? lead + " Listen for the k at the start." : lead + " Listen for the difference between " + kana[selected].at(-1) + " and " + sound.at(-1) + ".";
  };
  return choose(prefix, number, { intent: heard ? "auditory_recognition" : "visual_recognition", skill: heard ? "auditoryRecognition" : "recognition",
    concepts: [kanaConcept(glyph)], glyphs: [...new Set([glyph, ...choices.map(value => reading ? bySound(value) : value as Kana)])], teachingWords: [] },
    prompt ?? (heard ? "Which character did you hear?" : reading ? "How is " + glyph + " read?" : "Which character represents " + sound + "?"),
    reading ? sound : glyph, choices, glyph + " represents " + sound + ".", describe,
    heard ? { required: true, kind: "audio-recognition", transcript: glyph, meaning: sound, assetId: soundId(glyph) } : undefined,
    value => kanaConcept(reading ? bySound(value) : value as Kana));
}

const latin = (text: string, meaning: boolean): AnswerForm => ({ language: meaning ? "en" : "ja", script: "latin", text });
const hiragana = (text: string): AnswerForm => ({ language: "ja", script: "hiragana", text });
const wordReference = (word: WordKey) => word + " (" + words[word].reading + ") means " + words[word].meanings[0] + " in this unit.";
const soundReading = (text: string) => [...text].map(glyph => kana[glyph as Kana]).join("");
const sequenceText = (text: string) => [...text].map(glyph => glyph + " (" + kana[glyph as Kana] + ")").join(" → ");

function typed(prefix: string, number: number, intent: Common, instruction: string, prompt: string, forms: AnswerForm[],
  explanation: string, options: { media?: Authored["media"]; known?: KnownResponse[]; hint?: Kana; fallback?: "closed" | "uncertain" } = {}): Authored {
  const { media, known = [], hint, fallback = "closed" } = options;
  const row = hint && (kKana.includes(hint) ? kKana : vowelKana);
  const clues = hint && row ? ["Listen to the target sound.", "Compare " + [row[(row.indexOf(hint) + 1) % 5], hint, row[(row.indexOf(hint) + 2) % 5]].join("、") + ".",
    "The character is " + hint + ". Type it once, then try another example later."] : [];
  return { ...base(prefix, number, intent, instruction, prompt, explanation, media ? 4 : 3), mode: "text",
    answer: forms[0], alternatives: forms.slice(1), languages: [forms[0].language], scripts: [forms[0].script],
    normalization: forms[0].language === "en" ? "gloss" : forms[0].script === "latin" ? "latin_reading" : "strict",
    fallback, known, constraints: {}, media, hintSound: hint,
    hints: clues.map((text, index) => ({ text, revealsAnswer: index === 2 })),
  };
}

export function kanaRecall(prefix: string, number: number, glyph: Kana, hints = false, prompt?: string) {
  const sound = kana[glyph];
  return typed(prefix, number, { intent: "kana_recall", skill: "reading", concepts: [kanaConcept(glyph)], glyphs: [glyph], teachingWords: [] },
    "Type one hiragana character.", prompt ?? "Type the hiragana for " + sound + ".", [hiragana(glyph)], sound + " is written " + glyph + ".",
    { hint: hints ? glyph : undefined, known: [
      { text: sound, verdict: "partial", explanation: "You supplied the reading " + sound + ". Write its hiragana character, " + glyph + "." },
      ...(kKana.includes(glyph) ? [...vowelKana, ...kKana] : vowelKana).filter(other => other !== glyph).map(other => ({
        text: other, verdict: "incorrect" as const, mistake: "reading_confusion" as const, concept: kanaConcept(other),
        explanation: other + " represents " + kana[other] + ". " + glyph + " represents " + sound + ".",
      })),
    ] });
}

export function latinRead(prefix: string, number: number, kanaText: string, word?: WordKey, prompt?: string) {
  const glyphs = kanaOf(kanaText);
  return typed(prefix, number, { intent: "reading_decoding", skill: "reading", concepts: word ? [words[word].concept] : glyphs.map(kanaConcept),
    glyphs, teachingWords: word ? [word] : [] },
    "Use Latin letters.", prompt ?? "Read " + kanaText + " using Latin letters.", [latin(soundReading(kanaText), false)],
    sequenceText(kanaText) + " reads " + soundReading(kanaText) + ".");
}

export function wordChoice(prefix: string, number: number, word: WordKey, kind: "japanese" | "english" | "audio", choices: string[], prompt?: string): Authored {
  const wordMode = kind !== "english";
  const byMeaning = (value: string) => (Object.keys(words) as WordKey[]).find(key => words[key].meanings.some(meaning => meaning === value.toLowerCase()));
  const answer = wordMode ? word : choices.find(value => words[word].meanings.includes(value.toLowerCase()))!;
  return choose(prefix, number, { intent: kind === "audio" ? "auditory_recognition" : "semantic_recognition",
    skill: kind === "audio" ? "auditoryRecognition" : "meaning", concepts: [words[word].concept],
    glyphs: kanaOf([word, ...(wordMode ? choices : [])].join("")), teachingWords: [...new Set([word, ...choices.flatMap(value => {
      const key = wordMode ? value as WordKey : byMeaning(value);
      return key ? [key] : [];
    })])] }, prompt ?? (kind === "audio" ? "Which word did you hear?" : "What does " + word + " mean in this unit?"), answer, choices, wordReference(word),
    selected => {
      const key = wordMode ? selected as WordKey : byMeaning(selected);
      if (word === "いえ" && key === "うえ") return "いえ means house or home. うえ means above or on top. They share the final sound え, but their first sounds are different.";
      if (word === "えき" && key === "いけ") return "えき means train station. いけ means pond. Notice that the characters and their order are different.";
      if (word === "かお" && key === "こえ") return "かお refers to a face. こえ refers to a voice. Listen to both words and notice how their vowel sounds differ.";
      return (key ? wordReference(key) : selected + " refers to a different meaning.") + " " + wordReference(word);
    }, kind === "audio" ? { required: true, kind: "word-recognition", transcript: word, meaning: words[word].meanings[0], assetId: wordId(word) } : undefined,
    value => {
      const key = wordMode ? value as WordKey : byMeaning(value);
      return key ? words[key].concept : undefined;
    });
}

export function wordMeaning(prefix: string, number: number, word: WordKey, prompt?: string, hearing = false) {
  return typed(prefix, number, { intent: hearing ? "listening_comprehension" : "semantic_recall", skill: hearing ? "listeningComprehension" : "meaning",
    concepts: [words[word].concept], glyphs: kanaOf(word), teachingWords: [word] },
    hearing ? "Play the audio and answer in English." : "Type the meaning in English.",
    prompt ?? (hearing ? "What does this word mean in our vocabulary?" : "What does " + word + " mean in this unit?"),
    words[word].meanings.map(meaning => latin(meaning, true)), wordReference(word),
    { fallback: "uncertain", media: hearing ? { required: true, kind: "audio-meaning", transcript: word, meaning: words[word].meanings[0], assetId: wordId(word) } : undefined });
}

export function wordProduction(prefix: string, number: number, word: WordKey, prompt: string) {
  return typed(prefix, number, { intent: "vocabulary_production", skill: "production", concepts: [words[word].concept],
    glyphs: kanaOf(word), teachingWords: [word] }, "Write the word in hiragana.", prompt, [hiragana(word)], wordReference(word),
    { known: [{ text: words[word].reading, verdict: "partial", explanation: "You recalled the Japanese reading correctly. Now try writing it in hiragana: " + word + "." }] });
}

export function dictation(prefix: string, number: number, target: Kana | WordKey, kind: "kana" | "word" = "word") {
  const word = kind === "word" ? target as WordKey : undefined;
  const glyph = kind === "kana" ? target as Kana : undefined;
  const known: KnownResponse[] = word ? words[word].meanings.map(text => ({ text, verdict: "partial", semantic: true,
    explanation: "You identified the meaning. This activity asks you to transcribe the Japanese sounds as " + target + "." })) : [];
  return typed(prefix, number, { intent: "dictation", skill: "dictation", concepts: [word ? words[word].concept : kanaConcept(glyph!)],
    glyphs: kanaOf(target), teachingWords: word ? [word] : [] }, "Play the audio and type the sounds in hiragana.",
    glyph ? "Type the hiragana you heard." : "Type the Japanese sounds you hear.", [hiragana(target)], "Listen for " + sequenceText(target) + ".",
    { known, media: { required: true, kind: "dictation", transcript: target, meaning: word ? words[word].meanings[0] : kana[glyph!],
      assetId: word ? wordId(word) : soundId(glyph!) } });
}

export function tiles(prefix: string, number: number, prompt: string, options: string[], order: string[], slots?: string[], taughtWords: WordKey[] = []): Authored {
  const glyphs = kanaOf([...options, ...(slots ?? [])].join(""));
  const concepts = taughtWords.length ? taughtWords.map(word => words[word].concept) : glyphs.map(kanaConcept);
  const intent: Common = { intent: slots ? taughtWords.length ? "semantic_recognition" : "visual_recognition" : "kana_ordering",
    skill: slots ? "association" : "recognition",
    glyphs, concepts, teachingWords: taughtWords };
  const explanation = slots ? slots.map((slot, i) => slot + " → " + order[i]).join(" · ") : order.join(" → ");
  return { ...base(prefix, number, intent, slots ? "Match each cue with one tile." : "Put the tiles in order.", prompt, explanation, slots ? 2 : 3),
    mode: slots ? "matching" : "ordering", slots, tiles: options, sequence: order.map(answer => String(options.indexOf(answer))) };
}

export const note = (title: string, text: string): LessonBlock => ({ kind: "explanation", title, text });
export const discover = (glyph: Kana, text: string): LessonBlock => ({ kind: "kana", title: "Discover " + glyph, focus: text, showReading: true,
  characters: [{ glyph, reading: kana[glyph], note: text, audio: pronunciation(glyph) }] });
export const compare = (title: string, glyphs: Kana[], focus: string): LessonBlock => ({ kind: "sound-comparison", title, focus,
  cards: glyphs.map(glyph => ({ text: glyph, reading: kana[glyph], audio: pronunciation(glyph) })) });
export const wordCard = (word: WordKey): LessonBlock => ({
  kind: "vocabulary", title: "Meet " + word, term: { text: word, reading: words[word].reading }, meaning: words[word].meanings.slice(0, word === "あき" || word === "いえ" ? 2 : 1).join(" or "),
  audio: pronunciation(word), note: words[word].note, breakdown: [...word].map(glyph => ({ text: glyph, reading: kana[glyph as Kana], audio: pronunciation(glyph) })),
});
export const speaking = (word: WordKey): LessonBlock => ({ kind: "speaking", title: "Listen and repeat " + word,
  focus: "Listen, repeat, and optionally record yourself for comparison.", japanese: word, english: words[word].meanings[0], audio: pronunciation(word) });
