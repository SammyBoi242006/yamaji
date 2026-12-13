import { toHiragana } from "npm:wanakana@5.3.1";
import type { PlaybackRate, Skill, SmartAnswer, SmartFeedback, SmartQuestion } from "../../../_shared/smart.ts";
import { grade, type Check } from "../learningDeck.ts";
import { fitsScript, normalizeEducational, semanticIntents, type Assessment, type EducationScope } from "../course/education.ts";
import { assessmentAudioAllowed } from "../course/audioPolicy.ts";
import type { MistakeCategory } from "../../../_shared/education.ts";

export type TextPolicy = {
  format: "text";
  answer: string;
  reading?: string;
  japanese?: string[];
  kana?: string[];
  english?: string[];
  incorrect?: { text: string; error: string }[];
  allowRomaji?: boolean;
  allowGlossArticles?: boolean;
  ignoreSentencePunctuation?: boolean;
  answerScript?: "hiragana" | "katakana";
  meaningOnly?: string[];
  evidence: { semantic?: Skill; japanese?: Skill; kana?: Skill };
  explanation: string;
  correction?: string;
};
export type SmartCandidate = {
  question: SmartQuestion;
  policy: TextPolicy | Check;
  hints: string[];
  source: "catalog" | "authored";
  hintTarget?: string;
  contrast?: { answer: string; error: string; concept: string }[];
  remediationFor?: string;
  prerequisites?: string[];
  audioNote?: Pick<NonNullable<SmartFeedback["audio"]>, "transcript" | "meaning" | "lines">;
  education?: Assessment | EducationScope;
  previewPractice?: boolean;
};
export type Evidence = { skill: Skill; weight: number; positive: boolean; independent: boolean };
export type Evaluation = { feedback: SmartFeedback; evidence: Evidence[]; confusion?: string };
export type EvaluationAction = "answer" | "skip" | "reveal" | "report";
export const evidencePolicy = { recognition: 0.35, contextual: 0.85, meaning: 0.75, production: 1, order: 0.85, assistance: [1, 0.7, 0.35, 0.15], corrective: 0 } as const;

const japaneseLetters = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u;
const kanji = /\p{Script=Han}/u;
const latin = /\p{Script=Latin}/u;
const finalPunctuation = /[。．.!！？?]+$/u;
const normalizeJapanese = (value: string) => value.normalize("NFC").normalize("NFKC").trim().replace(finalPunctuation, "").trim();
export const readingForm = (value: string) => toHiragana(normalizeJapanese(value).replace(/[\s.・-]/gu, ""), { convertLongVowelMark: false });

function languageOf(value: string): SmartFeedback["language"] {
  if (japaneseLetters.test(value)) return latin.test(value) ? "mixed" : "japanese";
  return latin.test(value) ? "latin" : "none";
}

function englishForm(value: string, articles = false) {
  let text = value.normalize("NFKC").trim().toLowerCase().replaceAll("’", "'").replace(finalPunctuation, "")
    .replace(/\bwon't\b/g, "will not").replace(/\bcan't\b/g, "can not").replace(/n't\b/g, " not")
    .replace(/\s+/gu, " ").trim().replace(/^to (?=\S)/u, "");
  if (articles) text = text.replace(/^(a|an|the) /u, "");
  return text;
}

function oneEdit(a: string, b: string) {
  if (a === b || Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  return a.slice(i + 1) === b.slice(i + 1) || a.slice(i + 1) === b.slice(i) || a.slice(i) === b.slice(i + 1);
}

function readingError(answer: string, accepted: string[]) {
  accepted = accepted.filter(value => value !== answer);
  const noMarks = (s: string) => s.normalize("NFD").replace(/[\u3099\u309A]/gu, "");
  const removeSmall = (s: string) => s.replaceAll("っ", "");
  const largeTsu = (s: string) => s.replaceAll("っ", "つ");
  const largeGlide = (s: string) => s.replaceAll("ゃ", "や").replaceAll("ゅ", "ゆ").replaceAll("ょ", "よ");
  const shorten = (s: string) => s.replaceAll("ー", "").replace(/([こごそぞとどのほぼぽもよろを])(?:お|う)/gu, "$1")
    .replace(/([せぜてでねへべぺめれえ])(?:い|え)/gu, "$1");
  if (accepted.some(value => removeSmall(value) === answer || removeSmall(answer) === value || largeTsu(value) === largeTsu(answer))) return "SMALL_TSU_ERROR";
  if (accepted.some(value => largeGlide(value) === largeGlide(answer))) return "SMALL_KANA_ERROR";
  if (accepted.some(value => noMarks(value) === noMarks(answer))) return "DAKUTEN_ERROR";
  if (accepted.some(value => shorten(value) === shorten(answer) && Math.abs(value.length - answer.length) === 1)) return "LONG_VOWEL_ERROR";
  return "KANA_ERROR";
}

const errorBySkill: Partial<Record<Skill, string>> = {
  particle: "PARTICLE_ERROR", conjugation: "VERB_CONJUGATION_ERROR", formation: "GRAMMAR_FORMATION_ERROR",
  contextual: "CONTEXTUAL_MEANING_ERROR", comprehension: "READING_COMPREHENSION_ERROR", discrimination: "KANJI_VISUAL_CONFUSION",
  spelling: "SPELLING_ERROR", production: "VOCABULARY_PRODUCTION_ERROR", recognition: "KANJI_MEANING_CONFUSION",
};
const observedLegacyMistakes: Partial<Record<string, MistakeCategory>> = {
  TENSE_ERROR: "tense", NEGATION_ERROR: "polarity", SMALL_TSU_ERROR: "gemination", SMALL_KANA_ERROR: "small_kana",
  DAKUTEN_ERROR: "voicing", LONG_VOWEL_ERROR: "vowel_length", WRONG_WORD_SENSE: "meaning_confusion",
  KANJI_VISUAL_CONFUSION: "visual_confusion", SPELLING_ERROR: "orthography",
};

function teaching(error: string) {
  if (error === "SMALL_TSU_ERROR") return "Small っ adds a consonant beat. がっこう has that beat, while がこう does not.";
  if (error === "SMALL_KANA_ERROR") return "Small ゃ, ゅ and ょ join the previous kana into one beat. Check the size of the character.";
  if (error === "DAKUTEN_ERROR") return "Compare the voicing marks on the kana. A mark such as ゛ can change the consonant.";
  if (error === "LONG_VOWEL_ERROR") return "Compare the vowel length with the accepted reading.";
  if (error === "TENSE_ERROR") return "Look at the time expression in the sentence and match its tense.";
  if (error === "NEGATION_ERROR") return "The sentence needs an affirmative expression. The submitted answer changes its polarity.";
  return undefined;
}

export function evaluate(candidate: SmartCandidate, value: SmartAnswer | null, action: EvaluationAction, hint: number, corrective: boolean, rate?: PlaybackRate): Evaluation | null {
  const evaluation = gradeAnswer(candidate, value, action, hint, corrective);
  if (!evaluation) return null;
  const { education, audioNote, question } = candidate;
  const { feedback } = evaluation;
  const revealing = hint > 0 && (!!audioNote || !!education && !("legacy" in education) && education.hints.slice(0, hint).some(item => item.revealsAnswer));
  if (education && hint > 0) evaluation.evidence = evaluation.evidence.filter(item => item.positive && !revealing);
  if (revealing) {
    evaluation.evidence = [];
    evaluation.confusion = undefined;
    feedback.demonstrated = [];
    feedback.reinforce = [];
    feedback.notAssessed = [question.skill];
  }
  if (audioNote && feedback.status !== "invalid_question" && (action === "answer" || action === "reveal"))
    feedback.audio = { ...audioNote, assisted: revealing, playbackRate: rate };
  if (!education) return evaluation;
  feedback.evaluator = 2;
  const verdict = feedback.status === "partially_correct" ? "partially_demonstrated"
    : feedback.status === "invalid_question" ? "unavailable" : feedback.status === "skipped" ? "uncertain" : feedback.status;
  const objectiveDemonstrated = feedback.demonstrated.includes(question.skill);
  const error = feedback.errors[0];
  const category = verdict === "uncertain" || verdict === "unavailable" ? undefined : "legacy" in education
    ? ["known_contrast", "reading_difference", "reading_without_spelling"].includes(feedback.match) ? observedLegacyMistakes[error] : undefined
    : education.mode === "choice" ? education.distractors.find(item => item.mistake === error)?.mistake
    : education.mode === "text" ? education.known.find(item => item.mistake === error)?.mistake : undefined;
  feedback.educational = {
    questionId: education.id, familyId: education.family, contentVersion: education.version, policyVersion: "legacy" in education ? 1 : 2,
    objectiveId: education.objective, concepts: education.concepts, intent: education.intent, verdict,
    semanticCorrectness: feedback.semantic === null ? semanticIntents.has(education.intent) ? "unknown" : "not_applicable" : feedback.semantic ? "correct" : "incorrect",
    objectiveDemonstrated, missingSkills: [...new Set([...feedback.notAssessed, ...feedback.reinforce,
      ...(!objectiveDemonstrated ? [question.skill] : [])])],
    possibleMistakes: category ? [{ category, supportingEvidence: feedback.correction ?? feedback.normalized }] : [],
    confusedWith: category ? evaluation.confusion : undefined,
    method: feedback.match,
    alternative: feedback.match.endsWith("_variant") ? feedback.accepted : undefined,
    hintsUsed: hint,
    answerRevealed: revealing || action === "reveal",
    evidenceEligibility: action !== "answer" || verdict !== "correct" && verdict !== "incorrect" || corrective ? "none"
      : hint > 0 ? "assisted" : !evaluation.evidence.length ? "none" : question.input !== "text" ? "recognition" : "independent",
  };
  if (!("legacy" in education) && education.mode === "matching" && candidate.policy.format === "order" && Array.isArray(value) && education.slots) {
    const tiles = candidate.policy.options;
    feedback.educational.pairs = education.slots.map((cue, index) => ({ cue,
      response: tiles[Number(value[index])] ?? "", correct: education.sequence[index] === value[index] }));
  }
  if (candidate.previewPractice) {
    evaluation.evidence = [];
    evaluation.confusion = undefined;
    feedback.educational.preview = true;
    if (question.previewAudio) {
      feedback.educational.evidenceEligibility = "none";
      feedback.educational.objectiveDemonstrated = false;
      feedback.educational.missingSkills = [...new Set([...feedback.educational.missingSkills, question.skill])];
      feedback.demonstrated = [];
      feedback.reinforce = [];
    }
  }
  return evaluation;
}

function gradeAnswer(candidate: SmartCandidate, value: SmartAnswer | null, action: EvaluationAction, hint: number, corrective: boolean): Evaluation | null {
  const { question: q, policy: p } = candidate;
  const spec = candidate.education && !("legacy" in candidate.education) ? candidate.education : undefined;
  const text = typeof value === "string" ? value.trim() : "";
  const primary = q.skill;
  const readingSkill = primary === "reading" || primary === "onReading" || primary === "kunReading";
  const expected = p.format === "choice" ? p.options[Number(p.correct)] : p.format === "order" ? p.correct.map(id => p.options[Number(id)]).join("") : p.answer;
  if (action === "answer" && ((!text && !Array.isArray(value)) || (Array.isArray(value) && !value.length))) return null;

  const feedback: SmartFeedback = {
    status: action === "skip" ? "skipped" : "uncertain", score: null, match: "none", original: value, normalized: "",
    language: languageOf(text), expected: action === "skip" ? "" : expected, confidence: 0,
    semantic: null, grammatical: null, errors: [], demonstrated: [], reinforce: [], notAssessed: [],
    explanation: action === "skip" ? "Question skipped." : p.explanation, evaluator: 1, questionVersion: q.version,
  };
  if (action === "report") return { feedback: { ...feedback, match: "reported_ambiguity", expected: "", errors: ["AMBIGUOUS_QUESTION"],
    explanation: "This question was flagged for review. It did not affect your score, mastery, or review schedule." }, evidence: [] };
  const audioRequired = spec && ["auditory_recognition", "listening_comprehension", "dictation"].includes(spec.intent);
  const speechPreview = candidate.previewPractice && q.previewAudio && q.audioExercise?.optional && q.audioExercise.audio.source === "device" &&
    !!q.audioExercise.audio.script.trim();
  if (audioRequired && !speechPreview && (!q.audioExercise || !assessmentAudioAllowed(q.audioExercise))) return { feedback: {
    ...feedback, status: "invalid_question", match: "audio_unavailable", expected: "",
    explanation: "The required audio is unavailable. This activity was left ungraded.",
  }, evidence: [] };
  if (!expected || p.format === "choice" && new Set(p.options).size !== p.options.length) return { feedback: {
    ...feedback, status: "invalid_question", expected: "", errors: ["AMBIGUOUS_QUESTION"], explanation: "This question could not be graded reliably.",
  }, evidence: [] };
  if (action !== "answer") return { feedback: { ...feedback, match: action === "reveal" ? "revealed" : "none" }, evidence: [] };

  function result(status: SmartFeedback["status"], score: number | null, match: string, skill: Skill | undefined, confidence: number, error?: string): Evaluation {
    feedback.status = status;
    feedback.score = score;
    feedback.match = match;
    feedback.confidence = confidence;
    if (error) {
      feedback.errors = [error];
      feedback.correction = teaching(error) ?? (p.format === "text" ? p.correction : undefined);
    }
    if (status === "correct") feedback.accepted = text || feedback.normalized;
    if (skill && status === "correct") feedback.demonstrated = [skill];
    if (skill && status === "incorrect") feedback.reinforce = [skill];
    const weight = p.format === "choice" || spec?.mode === "matching" ? (primary === "comprehension" ? evidencePolicy.contextual : evidencePolicy.recognition)
      : p.format === "order" ? evidencePolicy.order : skill === "meaning" || skill === "contextual" ? evidencePolicy.meaning : evidencePolicy.production;
    return {
      feedback,
      evidence: skill && (status === "correct" || status === "incorrect") && !corrective ? [{
        skill, weight: weight * (evidencePolicy.assistance[hint] ?? 0) * confidence, positive: status === "correct",
        independent: hint === 0 && (p.format === "text" || !candidate.education && p.format !== "choice"),
      }] : [],
    };
  }

  if (p.format !== "text") {
    const selected = spec?.mode === "choice" ? String(q.options?.findIndex(item => item.id === value) ?? -1) : value;
    const graded = grade(p, selected);
    if (!graded) return null;
    feedback.normalized = graded.choice;
    if (graded.correct) {
      if (spec && semanticIntents.has(spec.intent)) feedback.semantic = true;
      return result("correct", 1, p.format, primary, 1);
    }
    if (p.format === "order" && Array.isArray(value) && value.length < p.correct.length &&
        [p.correct, ...(p.alternatives ?? [])].some(sequence => value.every((id, i) => id === sequence[i]))) {
      return result("partially_correct", value.length / p.correct.length, "correct_prefix", undefined, 1, "WORD_ORDER_ERROR");
    }
    if (spec?.mode === "choice") {
      const distractor = spec.distractors.find(item => item.id === value);
      if (semanticIntents.has(spec.intent)) feedback.semantic = false;
      const evaluation = result("incorrect", 0, "choice", primary, 1, distractor?.mistake);
      feedback.correction = distractor?.explanation ?? spec.feedback.contrast;
      return { ...evaluation, confusion: distractor?.concept };
    }
    const contrast = candidate.contrast?.find(item => item.answer === graded.choice);
    const diagnosed = result("incorrect", 0, p.format, primary, 1, contrast?.error ?? (p.format === "order" ? "WORD_ORDER_ERROR" : errorBySkill[primary] ?? "CONTEXT_INTERPRETATION_ERROR"));
    return { ...diagnosed, confusion: contrast?.concept };
  }

  if (typeof value !== "string") return null;
  if (spec?.mode === "text") {
    const normalized = normalizeEducational(text, spec.normalization);
    feedback.normalized = normalized;
    const accepts = (answer: string) => normalizeEducational(answer, spec.normalization) === normalized;
    const forms = [spec.answer, ...spec.alternatives];
    const accepted = forms.find(form => accepts(form.text) && spec.languages.includes(form.language) &&
      spec.scripts.includes(form.script) && fitsScript(normalized, form.script));
    if (accepted) {
      if (semanticIntents.has(spec.intent)) feedback.semantic = true;
      if (spec.constraints.construction || spec.constraints.register || spec.constraints.tense || spec.constraints.polarity) feedback.grammatical = true;
      return result("correct", 1, accepted === spec.answer ? "canonical" : accepted.language === "en" && spec.answer.language === "ja" ?
        "contextual_equivalent" : "curated_variant", primary, 1);
    }
    const known = spec.known.find(item => accepts(item.text));
    if (known) {
      feedback.semantic = known.semantic ?? null;
      feedback.notAssessed = known.missing ?? [primary];
      if (known.mistake === "polarity" || known.mistake === "tense" || known.mistake === "register" || known.mistake === "missing_component") feedback.grammatical = false;
      const evaluation = result(known.verdict === "partial" ? "partially_correct" : "incorrect", known.verdict === "partial" ? 0.5 : 0,
        "known_contrast", known.verdict === "incorrect" ? primary : undefined, 1, known.mistake);
      feedback.correction = known.explanation;
      return { ...evaluation, confusion: known.concept };
    }
    if (!spec.scripts.some(script => fitsScript(normalized, script))) {
      feedback.explanation = "Use the language and writing system named in the instruction.";
      return result("uncertain", null, "unsupported_script", undefined, 0);
    }
    if (spec.fallback === "closed") {
      if (semanticIntents.has(spec.intent)) feedback.semantic = false;
      const evaluation = result("incorrect", 0, "closed_answer", primary, 1);
      if (candidate.previewPractice && spec.answer.script === "hiragana") {
        const expected = Array.from(spec.answer.text);
        const submitted = Array.from(normalized);
        const differences = expected.flatMap((glyph, index) => glyph === submitted[index] ? [] :
          [submitted[index] ? "Sound " + (index + 1) + " is " + glyph + ". You entered " + submitted[index] + "."
            : "Sound " + (index + 1) + " is missing. Add " + glyph + "."]);
        const extra = submitted.slice(expected.length).join("");
        feedback.correction = [...differences, ...(extra ? ["Extra at the end: " + extra + "."] : [])].join(" ");
      }
      return evaluation;
    }
    feedback.explanation = "Yamaji could not verify this response. Try another wording or compare it with the reference.";
    return result("uncertain", null, "unverified", undefined, 0);
  }
  feedback.reading = p.reading;
  if (p.answerScript && !fitsScript(normalizeEducational(text, "strict"), p.answerScript)) {
    feedback.notAssessed = [primary];
    feedback.explanation = `Give the reading in ${p.answerScript}. ${p.explanation}`;
    return result("uncertain", null, "unsupported_script", undefined, 0);
  }
  const normalize = (value: string) => {
    const japanese = normalizeJapanese(value);
    return p.ignoreSentencePunctuation ? japanese.replace(/[、。！？,.!?\s]/gu, "") : japanese;
  };
  const jp = normalize(text);
  const en = englishForm(text, p.allowGlossArticles);
  const rawReading = languageOf(jp) === "japanese" && !kanji.test(jp) || (p.allowRomaji && /^[a-z' -]+$/iu.test(jp));
  const kana = rawReading ? readingForm(jp.toLowerCase()) : "";
  const kanaVariants = p.kana?.map(readingForm) ?? [];
  const variants = [p.answer, ...(p.japanese ?? [])].filter(word => japaneseLetters.test(word));
  const english = p.english?.map(word => englishForm(word, p.allowGlossArticles)) ?? [];
  feedback.normalized = feedback.language === "latin" ? en : jp;

  if (p.evidence.japanese && variants.some(word => normalize(word) === jp)) {
    feedback.grammatical = ["conjugation", "particle", "formation"].includes(p.evidence.japanese) ? true : null;
    return result("correct", 1, jp === normalize(p.answer) ? "canonical" : "japanese_variant", p.evidence.japanese, 1);
  }
  if (p.evidence.semantic && english.includes(en)) {
    feedback.semantic = true;
    feedback.notAssessed = [...new Set<Skill>(["production", "spelling", "reading", "conjugation", primary].filter(skill => skill !== p.evidence.semantic) as Skill[])];
    return result("correct", 1, "contextual_equivalent", p.evidence.semantic, 1);
  }
  if (p.evidence.kana && kanaVariants.includes(kana)) {
    feedback.normalized = kana;
    feedback.notAssessed = ["spelling"];
    return result("correct", 1, feedback.language === "latin" ? "romaji" : "kana_variant", p.evidence.kana, 1);
  }
  if (p.meaningOnly?.some(meaning => englishForm(meaning) === en)) {
    feedback.semantic = true;
    feedback.notAssessed = [primary];
    feedback.explanation = `You understood the meaning. This activity asks for the Japanese wording. ${p.explanation}`;
    return result("partially_correct", 0.5, "meaning_only", undefined, 1);
  }
  const rejected = p.incorrect?.find(({ text: item }) => normalize(item) === jp || englishForm(item) === en);
  const negative = /\b(not|never|without|no)\b/u.test(en);
  if (rejected || (negative && english.length && !english.some(word => /\b(not|never|without|no)\b/u.test(word)))) {
    const error = rejected?.error ?? "NEGATION_ERROR";
    const skill = feedback.language === "latin" && p.evidence.semantic ? p.evidence.semantic : primary;
    feedback.semantic = skill === p.evidence.semantic ? false : null;
    feedback.grammatical = feedback.language === "japanese" && ["TENSE_ERROR", "NEGATION_ERROR", "PARTICLE_ERROR", "VERB_CONJUGATION_ERROR"].includes(error) ? false : null;
    return result("incorrect", 0, "known_contrast", skill, 1, error);
  }
  if (primary === "spelling" && kanaVariants.includes(kana)) {
    feedback.notAssessed = ["spelling"];
    return result("partially_correct", 0.5, "reading_without_spelling", "reading", 1, "SPELLING_ERROR");
  }
  if ((readingSkill || primary === "dictation") && kana && /[\p{Script=Hiragana}ー]/u.test(kana)) {
    const readings = [...kanaVariants, ...variants.filter(word => !kanji.test(word)).map(word => readingForm(normalize(word)))];
    return result("incorrect", 0, "reading_difference", primary, 0.95, readingError(kana, readings));
  }
  if (primary === "particle" && /^[\p{Script=Hiragana}]{1,3}$/u.test(jp)) {
    feedback.grammatical = false;
    const contrast = candidate.contrast?.find(item => item.answer === jp);
    return { ...result("incorrect", 0, "particle_difference", primary, 0.95, "PARTICLE_ERROR"), confusion: contrast?.concept };
  }
  const near = english.some(word => word.length >= 5 && oneEdit(en, word));
  feedback.explanation = near ? "This resembles an accepted answer, but its spelling is unclear. It was left ungraded." :
    `Yamaji could not verify this answer. ${p.explanation}`;
  return result("uncertain", null, near ? "possible_spelling" : "unverified", undefined, 0, near ? "SPELLING_ERROR" : "INSUFFICIENT_EVIDENCE");
}
