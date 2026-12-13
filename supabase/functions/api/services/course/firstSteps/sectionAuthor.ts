import type { ContextIllustration, LessonBlock, LessonKind } from "../../../../_shared/course.ts";
import type { AssessmentIntent, MistakeCategory } from "../../../../_shared/education.ts";
import type { Skill } from "../../../../_shared/smart.ts";
import type { AnswerForm, AssessmentMedia, KnownResponse } from "../education.ts";
import { draftReview, note, pronunciation, words, wordId, type Authored, type FirstStepsLesson, type WordKey } from "./content.ts";
import type { SectionAudio } from "./edition.ts";
import { ambiguousSound, asHiragana, asKatakana, encoding, kanaReading, sameKanaGroup, soundConcept, soundReadings, soundRef, soundTokens } from "./sectionSounds.ts";

type Lexical = { display: string; spelling: string; glosses: string[]; reading: string; note?: string; concept: string };
type Row = [display: string, spelling: string, glosses: string, reading?: string, note?: string];
type ExerciseFields<T> = T extends Authored ? Omit<T, "id" | "version" | "objective" | "prerequisites" | "publication"> : never;
type Exercise = ExerciseFields<Authored> & { reserve?: boolean };
type Metadata = Pick<Exercise, "intent" | "skill" | "concepts" | "glyphs" | "teachingWords">;
const provenance = { ...draftReview, provenance: "Yamaji Phase 7A supplied curriculum and deterministic authored question families" };
const kana = (text: string): AnswerForm => ({ text, language: "ja", script: /^[ァ-ヶー]+$/u.test(text) ? "katakana" : "hiragana" });
const latin = (text: string, meaning = false): AnswerForm => ({ text, language: meaning ? "en" : "ja", script: "latin" });
const glossForm = (text: string): AnswerForm => /^\d+$/u.test(text) ? { text, language: "number", script: "digits" } : latin(text, true);
const japanese = (text: string): AnswerForm => ({ text, language: "ja", script: "japanese" });
const unique = <T>(items: T[]) => [...new Set(items)];

export function sectionAuthor() {
  const vocabulary = new Map<string, Lexical>(Object.entries(words).map(([display, value]) => [display, {
    display, spelling: value.concept.startsWith("word:") ? value.concept.slice(5) : display, glosses: value.meanings, reading: value.reading, note: value.note, concept: value.concept,
  }]));
  const audio = new Map<string, SectionAudio>();
  const entry = (word: string) => {
    const value = vocabulary.get(word);
    if (!value) throw new Error("Unknown lexical entry " + word);
    return value;
  };
  function lexicon(rows: Row[]) {
    for (const [display, spelling, glosses, reading, note] of rows) {
      if (vocabulary.has(display)) throw new Error("Duplicate lexical entry " + display);
      vocabulary.set(display, { display, spelling, glosses: glosses.split("|"), reading: reading ?? kanaReading(display), note,
        concept: "word:" + spelling });
    }
    return rows.map(row => row[0]);
  }
  function asset(id: string, japanese: string, reading: string, concept: string, context: string) {
    if (!audio.has(id)) audio.set(id, { id, japanese, reading, concept, context, version: 1, provider: "Pending licensed Japanese recording",
      source: "pending_recording", durationMs: null, pronunciationReview: "pending", license: null, offline: false });
    return id;
  }
  const symbolAudio = (glyph: string) => asset(soundRef(glyph), glyph, soundReadings.get(glyph)!, soundConcept(glyph), "isolated-kana");
  function lexicalAudio(word: string) {
    const term = entry(word);
    return asset(Object.hasOwn(words, word) ? wordId(word as WordKey) : "n5.first-steps.word." + encoding(word),
      word, term.reading, term.concept, "natural-word");
  }
  const phraseAudio = (text: string, concept = "course:n5:first-steps:practical", context = "natural-expression") =>
    asset("n5.first-steps." + context + "." + encoding(text), text, text, concept, context);

  function prepare(intent: Metadata, prompt: string, instruction: string, explanation: string, category: string, core: boolean) {
    return { ...intent, prompt, instruction, cognitiveDemand: 2 as Exercise["cognitiveDemand"], hints: [], secondarySkills: [],
      feedback: { explanation, remediation: [] }, family: ["first-steps", category, intent.intent, ...intent.concepts.map(encoding)].join("."),
      reserve: !core };
  }
  function choice(intent: Metadata, category: string, prompt: string, answer: string, choices: string[], explanation: string,
    wrong: (value: string) => [string, string | undefined], settings: { core?: boolean; media?: AssessmentMedia; recording?: boolean; context?: string; mistake?: MistakeCategory } = {}): Exercise {
    const options = unique([answer, ...choices]).map((text, index) => ({ id: "opt-" + index, text }));
    if (options.length < 2) throw new Error("Insufficient choices for " + prompt);
    return { ...prepare(intent, prompt, settings.media ? "Play the audio and choose an answer." : "Choose one answer.", explanation, category, settings.core ?? true),
      mode: "choice", options, correct: options[0].id, context: settings.context, media: settings.media, previewRequiresRecording: settings.recording,
      distractors: options.slice(1).map(option => {
        const [explanation, concept] = wrong(option.text);
        return { ...option, category: settings.media ? "phonological" : intent.intent === "visual_recognition" ? "visual" : "semantic",
          mistake: settings.mistake ?? (settings.media ? "sound_discrimination" : intent.intent === "visual_recognition" ? "visual_confusion" : "meaning_confusion"),
          explanation, concept };
      }) };
  }
  function typed(intent: Metadata, category: string, prompt: string, forms: AnswerForm[], explanation: string, settings: {
    core?: boolean; media?: AssessmentMedia; recording?: boolean; context?: string; sentence?: boolean; instruction?: string; known?: KnownResponse[];
  } = {}): Exercise {
    const answer = forms[0];
    return { ...prepare(intent, prompt, settings.instruction ?? (settings.media ? "Listen before typing."
      : answer.language === "en" ? "Answer in English." : answer.script === "latin" ? "Use Latin letters." : "Use Japanese " + (answer.script === "japanese" ? "writing." : answer.script + ".")),
      explanation, category, settings.core ?? true), cognitiveDemand: settings.media ? 4 : 3, context: settings.context,
      mode: "text", answer, alternatives: forms.slice(1), languages: unique(forms.map(form => form.language)), scripts: unique(forms.map(form => form.script)),
      constraints: {}, known: settings.known ?? [], media: settings.media, previewRequiresRecording: settings.recording,
      fallback: answer.language === "en" || settings.sentence ? "uncertain" : "closed",
      normalization: answer.language === "en" ? "gloss" : answer.script === "latin" ? "latin_reading" : settings.sentence ? "sentence" : "strict" };
  }
  const sym = (glyph: string, intent: AssessmentIntent, skill: Skill, alternatives: string[] = []): Metadata =>
    ({ intent, skill, concepts: [soundConcept(glyph)], glyphs: unique([glyph, ...alternatives]), teachingWords: [] });
  const vocabularyTarget = (word: string, intent: AssessmentIntent, skill: Skill, choices: string[] = []): Metadata =>
    ({ intent, skill, concepts: [entry(word).concept], glyphs: unique([word, ...choices].flatMap(soundTokens)), teachingWords: unique([word, ...choices]) });
  const reading = (glyph: string) => {
    const value = soundReadings.get(glyph);
    if (!value) throw new Error("Unknown kana " + glyph);
    return value;
  };
  const gloss = (word: string) => word + " means " + entry(word).glosses[0] + " in this activity.";

  function identify(glyph: string, others: string[], prompt?: string, core = true): Exercise {
    const accepted = others.filter(other => other !== glyph && (prompt || reading(other) !== reading(glyph)));
    return choice(sym(glyph, "visual_recognition", "recognition", accepted), "b", prompt ?? "Which character represents " + reading(glyph) + "?",
      glyph, accepted, glyph + " represents " + reading(glyph) + ".", value => [value + " represents " + reading(value) + ".", soundConcept(value)], { core });
  }
  function readChoice(glyph: string, others: string[], core = true): Exercise {
    const answers = others.filter(other => other !== glyph && reading(other) !== reading(glyph));
    return choice(sym(glyph, "visual_recognition", "recognition", answers), "a", "What is the reading of " + glyph + "?",
      reading(glyph), answers.map(reading), glyph + " represents " + reading(glyph) + ".",
      value => {
        const other = answers.find(item => reading(item) === value)!;
        return [value + " is the reading of " + other + ". " + glyph + " represents " + reading(glyph) + ".", soundConcept(other)];
      }, { core });
  }
  function recall(glyph: string, prompt?: string, core = true): Exercise {
    const similar = ["めぬ", "むす", "れわね", "るろ", "シツ", "ソン", "クケ", "ヌス", "ワウ"].map(group => Array.from(group)).find(group => group.includes(glyph));
    const known: KnownResponse[] = (similar ?? []).filter(value => value !== glyph).map(text => ({ text, concept: soundConcept(text), verdict: "incorrect",
      mistake: "visual_confusion", explanation: text + " represents " + reading(text) + ". The requested form is " + glyph + "." }));
    if (glyph.length === 2 && /[ゃゅょャュョ]/u.test(glyph)) {
      const full = glyph.replace(/[ゃゅょャュョ]/u, tail => String.fromCodePoint(tail.codePointAt(0)! + 1));
      known.push({ text: full, verdict: "incorrect", mistake: "small_kana", explanation: "Use a small " + glyph[1] + " to write " + glyph + " as one rhythmic unit." });
    }
    const item = typed(sym(glyph, "kana_recall", "reading", prompt ? soundTokens(prompt) : []), "d",
      prompt ?? "Type the " + (glyph === asKatakana(glyph) ? "katakana" : "hiragana") + " for " + reading(glyph) + ".",
      [kana(glyph)], glyph + " represents " + reading(glyph) + ".", { core, known });
    item.hints = [{ revealsAnswer: false, text: prompt?.startsWith("Add") || prompt?.startsWith("Remove")
      ? "Keep the base shape and change the mark at the upper right." : glyph.length === 2
      ? "Think of the base kana first, then add the smaller character." : "Recall the shape of the character and use the script requested." }];
    return item;
  }
  function decode(text: string, word = false, expected = kanaReading(text), prompt = "Read " + text + " using Latin letters.", core = true): Exercise {
    const glyphs = unique(soundTokens(text));
    const metadata = word ? vocabularyTarget(text, "reading_decoding", "reading") :
      { intent: "reading_decoding" as const, skill: "reading" as const, concepts: glyphs.map(soundConcept), glyphs, teachingWords: [] };
    return typed(metadata, "a", prompt, [latin(expected)], text + " reads " + expected + " in this activity.", { core });
  }
  function hearKana(glyph: string, others: string[], core = true): Exercise {
    const index = others.indexOf(glyph);
    const ordered = index < 0 ? others : [...others.slice(index + 1), ...others.slice(0, index)];
    const alternatives = ordered.filter(other => reading(other) !== reading(glyph)).slice(0, 3);
    if (ambiguousSound(glyph) || !alternatives.length) throw new Error("Ambiguous isolated audio " + glyph);
    return choice(sym(glyph, "auditory_recognition", "auditoryRecognition", alternatives), "c", "Which character did you hear?", glyph, alternatives,
      "The recording represents " + glyph + " (" + reading(glyph) + ").", value => [value + " represents " + reading(value) + ".", soundConcept(value)],
      { core, media: { required: true, kind: "audio-recognition", transcript: glyph, meaning: reading(glyph), assetId: symbolAudio(glyph) } });
  }
  function families(glyphs: string[], kinds = "ABCD", options: { coreRecall?: boolean; coreAudio?: boolean } = {}): Exercise[] {
    return glyphs.flatMap((glyph, index) => {
      const ordered = [...glyphs.slice(index + 1), ...glyphs.slice(0, index)].filter(value => reading(value) !== reading(glyph));
      const local = ordered.filter(value => sameKanaGroup(glyph, value));
      const other = (local.length ? local : ordered).slice(0, 3);
      const name = /^[ァ-ヶ]/u.test(glyph) ? "katakana" : "hiragana";
      const special = (glyph === "を" || glyph === "ヲ") ? "Which is the " + name + " particle chart form traditionally romanised wo?" :
        (glyph === "ぢ" || glyph === "ヂ") ? "Add dakuten to " + (name === "katakana" ? "チ" : "ち") + "." :
        (glyph === "づ" || glyph === "ヅ") ? "Add dakuten to " + (name === "katakana" ? "ツ" : "つ") + "." : undefined;
      return [
        ...(kinds.includes("A") && other.length ? [readChoice(glyph, other, !kinds.includes("B"))] : []),
        ...(kinds.includes("B") && other.length ? [identify(glyph, other, special)] : []),
        ...(kinds.includes("C") && !ambiguousSound(glyph) && other.length ? [hearKana(glyph, other, options.coreAudio ?? true)] : []),
        ...(kinds.includes("D") ? [recall(glyph, special, options.coreRecall ?? true)] : []),
      ];
    });
  }

  function wordPick(word: string, options: string[], prompt?: string, context?: string, core = true): Exercise {
    if (!options.length) return produce(word, prompt ?? "Write the Japanese word for " + entry(word).glosses[0] + ".", core);
    return choice(vocabularyTarget(word, context ? "reading_comprehension" : "semantic_recognition", context ? "comprehension" : "meaning", options),
      context ? "j" : "e", prompt ?? "Which word means " + entry(word).glosses[0] + "?", word, options, gloss(word),
      value => [gloss(value), entry(value).concept], { core, context });
  }
  function meaning(word: string, prompt?: string, core = true): Exercise {
    return typed(vocabularyTarget(word, "semantic_recall", "meaning"), "e", prompt ?? "What does " + word + " mean in this unit?",
      entry(word).glosses.map(glossForm), gloss(word), { core });
  }
  function picturedWord(word: string, options: string[], illustration: ContextIllustration, prompt = "Choose the Japanese label for the illustration."): Exercise {
    return { ...wordPick(word, options, prompt), illustration };
  }
  function produce(word: string, prompt?: string, core = true): Exercise {
    return typed(vocabularyTarget(word, "vocabulary_production", "production"), "f", prompt ?? "Write the Japanese word for " + entry(word).glosses[0] + ".",
      [kana(word)], gloss(word), { core });
  }
  function hearMeaning(word: string): Exercise {
    return typed(vocabularyTarget(word, "listening_comprehension", "listeningComprehension"), "g", "What does this word mean in our learned vocabulary?",
      entry(word).glosses.map(glossForm), gloss(word),
      { instruction: "Play the audio and answer in English.", media: { required: true, kind: "audio-meaning",
        transcript: word, meaning: entry(word).glosses[0], assetId: lexicalAudio(word) } });
  }
  function dictate(text: string, character = false): Exercise {
    const metadata = character ? sym(text, "dictation", "dictation") : vocabularyTarget(text, "dictation", "dictation");
    const correction: Record<string, [text: string, explanation: string]> = {
      "くつ": ["くち", "The final sound should be つ, read as tsu, rather than ち, read as chi."],
      "せんせい": ["せんせ", "The last part is written せい. Keep the final い."],
      "おとうさん": ["おとさん", "Write the long vowel with う after と."],
      "きょう": ["きょ", "Write the final う to preserve the long vowel."],
      "りょこう": ["りょこ", "Write the final う after こ to preserve the long vowel."],
      "がっこう": ["がっこ", "Write the final う after こ to preserve the long vowel."],
      "コーヒー": ["コーヒ", "The final ヒ is followed by ー. Keep the long vowel."],
      "ジュース": ["ジュス", "Use ー after ジュ to show its long vowel."],
    };
    const missed = correction[text];
    const known: KnownResponse[] = missed ? [{ text: missed[0], explanation: missed[1], verdict: "incorrect",
      mistake: text === "くつ" ? "sound_discrimination" : "vowel_length", missing: ["dictation"] }] : [];
    if (/[っッ]/u.test(text)) known.push({ text: text.replace(/[っッ]/u, ""), explanation: "Keep small " +
      (text.includes("っ") ? "っ" : "ッ") + " to show the doubled consonant in " + text + ".", verdict: "incorrect", mistake: "gemination", missing: ["dictation"] });
    return typed(metadata, "h", "Type the Japanese sounds you hear.", [kana(text)], "The transcription is " + text + ".",
      { known, media: { required: true, kind: "dictation", transcript: text, meaning: character ? reading(text) : entry(text).glosses[0],
        assetId: character ? symbolAudio(text) : lexicalAudio(text) } });
  }
  function soundContrast(target: string, other: string): Exercise {
    const glyphs = unique([target, other].flatMap(soundTokens));
    const concept = soundConcept(glyphs.find(glyph => ["っ", "ッ", "ー"].includes(glyph) || glyph.length > 1) ?? glyphs[0]);
    return choice({ intent: "auditory_recognition", skill: "auditoryRecognition", concepts: [concept], glyphs, teachingWords: [] }, "i",
      "Listen and choose the exact written form.", target, [other], "The recording matches " + target + ".", value => [value + " is a different sound sequence.", undefined],
      { recording: true, media: { required: true, kind: "sound-discrimination", transcript: target, meaning: "Exact sound sequence",
        assetId: phraseAudio(target, concept, "sound-contrast") } });
  }
  function writtenChoice(target: string, others: string[], prompt: string, explanation: string, conceptGlyph?: string): Exercise {
    const glyphs = unique([target, ...others, prompt].flatMap(soundTokens));
    return choice(sym(conceptGlyph ?? soundTokens(target)[0], "visual_recognition", "discrimination", glyphs), "i", prompt, target, others, explanation,
      value => [value + " does not satisfy the written distinction in this question. " + explanation,
        soundReadings.has(value) ? soundConcept(value) : undefined]);
  }
  function beats(word: string) {
    const glyphs = soundTokens(word);
    return typed(vocabularyTarget(word, "reading_decoding", "reading"), "i", "How many rhythmic sound units are in " + word + "?",
      [glossForm(String(glyphs.length)), glossForm(["zero", "one", "two", "three", "four", "five", "six", "seven"][glyphs.length])],
      glyphs.join("・") + " has " + glyphs.length + " mora.", { instruction: "Type the number of rhythmic units." });
  }
  function transfer(glyph: string, contextForm = asHiragana(glyph), core = true) {
    return recall(glyph, "Convert hiragana " + contextForm + " into katakana.", core);
  }
  function dialogue(lines: [speaker: string, text: string, translation: string][], meaningText: string, prompt: string, answers: string[],
    options: { distractors?: string[]; context?: string; words: string[]; conceptWord: string }): Exercise {
    const transcript = lines.map(line => line[1]).join(" ");
    const metadata = vocabularyTarget(options.conceptWord, "listening_comprehension", "listeningComprehension", options.words);
    metadata.glyphs = unique([...metadata.glyphs, ...soundTokens(transcript)]);
    const media: AssessmentMedia = { required: true, kind: "dialogue-listening", transcript, meaning: meaningText,
      assetId: phraseAudio(transcript, metadata.concepts[0], "dialogue"),
      lines: lines.map(([speaker, transcript, translation], index) => ({
        id: "line-" + (index + 1), speaker, transcript, translation, assetId: phraseAudio(transcript, metadata.concepts[0], "dialogue-line"),
      })) };
    const explanation = meaningText;
    const question = [options.context, prompt].filter(Boolean).join(" ");
    return options.distractors?.length ? choice(metadata, "j", question, answers[0], options.distractors, explanation,
      value => [value + " is a different response. " + explanation, undefined], { media }) :
      typed(metadata, "j", question, answers.map(value => latin(value, true)), explanation, { media, instruction: "Listen and answer in English." });
  }
  function practical(word: string, prompt: string, alternatives: string[] = [], situation?: string) {
    const metadata = vocabularyTarget(word, "practical_response", "construction");
    const forms = [word, ...alternatives].map(japanese);
    metadata.glyphs = unique([...metadata.glyphs, ...alternatives.flatMap(soundTokens)]);
    return typed(metadata, "j", prompt, forms, situation ?? gloss(word), { sentence: true,
      instruction: "Write an appropriate Japanese expression." });
  }
  function contextualTerms(word: string, prompt: string, response: string, alternatives: string[], context: string, others: string[]) {
    return typed(vocabularyTarget(word, "reading_comprehension", "comprehension", others), "j", prompt,
      [response, ...alternatives].map(japanese), "The drinks on this menu are コーヒー and ジュース.",
      { context, instruction: "Type both Japanese labels separated by a comma." });
  }

  function cards(title: string, glyphs: string[], focus: string): LessonBlock {
    return { kind: "sound-comparison", title, focus, cards: glyphs.map(glyph => {
      symbolAudio(glyph);
      return { text: glyph, reading: reading(glyph), audio: pronunciation(glyph) };
    }) };
  }
  function discoveries(glyphs: string[], guidance: Record<string, string> = {}): LessonBlock[] {
    return glyphs.map(glyph => {
      symbolAudio(glyph);
      const focus = guidance[glyph] ?? "Listen to the Japanese model. Use the Latin letters as a reading guide.";
      return { kind: "kana", title: "Discover " + glyph, focus, showReading: true,
        characters: [{ glyph, reading: reading(glyph), note: focus, audio: pronunciation(glyph) }] };
    });
  }
  function wordCards(terms: string[]): LessonBlock[] {
    return terms.map(word => {
      const term = entry(word);
      lexicalAudio(word);
      return { kind: "vocabulary", title: "Meet " + word, term: { text: word, reading: term.reading }, meaning: term.glosses.slice(0, 2).join(" · "),
        audio: pronunciation(word), note: term.note ?? (term.spelling !== word ? "This lesson uses a kana learning form. In everyday writing you may see " + term.spelling + "." : undefined),
        breakdown: soundTokens(word).map(text => ({ text, reading: soundReadings.get(text) ?? "", audio: pronunciation(text) })) };
    });
  }
  function example(text: string, english: string, title = "In context"): LessonBlock {
    phraseAudio(text);
    return { kind: "example", title, japanese: text, english, audio: pronunciation(text) };
  }
  function speaking(text: string): LessonBlock {
    lexicalAudio(text);
    return { kind: "speaking", title: "Listen and repeat", japanese: text, english: entry(text).glosses[0],
      focus: "Repeat at a comfortable pace. You can record a comparison or skip.", audio: pronunciation(text) };
  }

  function node(number: number, id: string, title: string, kind: LessonKind | "kana" | "recognition" | "checkpoint", outcome: string, blocks: LessonBlock[], exercises: Exercise[],
    extra: { kana?: string[]; words?: string[]; minutes?: number } = {}): FirstStepsLesson {
    return { id, title, kind: kind === "kana" ? "writing" : kind === "recognition" || kind === "checkpoint" ? "reading" : kind,
      outcome, blocks, minutes: extra.minutes ?? (blocks.length ? 8 : 12), introduces: extra.kana ?? [], introducesWords: extra.words ?? [],
      core: exercises.flatMap((item, index) => item.reserve ? [] : [index + 1]),
      items: exercises.map(({ reserve: _reserve, ...item }, index) => ({
        ...item, id: "fs-n" + number + "-q" + String(index + 1).padStart(3, "0"), version: 1, objective: "", prerequisites: [], publication: provenance,
      })),
    };
  }
  return { vocabulary, audio, lexicon, note, cards, discoveries, wordCards, example, speaking, node, families, identify, recall, decode,
    hearKana, hearMeaning, dictate, wordPick, picturedWord, produce, meaning, writtenChoice, beats, soundContrast, transfer, dialogue, practical, contextualTerms };
}

export type SectionAuthor = ReturnType<typeof sectionAuthor>;
export const part = (title: string, exercises: Exercise[]) => exercises.map(item => ({ ...item, part: title }));
export const row = (glyphs: string) => Array.from(glyphs);
export const kata = (glyphs: string[]) => glyphs.map(asKatakana);
