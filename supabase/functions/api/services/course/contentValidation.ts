import { skillLabels, type JapaneseAudio } from "../../../_shared/smart.ts";
import { mistakeCategories } from "../../../_shared/education.ts";
import { reviewedAudio } from "./audioPolicy.ts";
import { fitsScript, normalizeEducational, productionIntents, rubric, semanticIntents, type AssessmentItem, type InstructionalActivity,
  type LearningObjective, type Publication } from "./education.ts";

export type Issue = { code: string; severity: "error" | "review"; detail: string };
export type ValidationContext = {
  objectives: ReadonlyMap<string, LearningObjective>;
  concepts: ReadonlySet<string>;
  introduced: (objective: LearningObjective, concept: string) => boolean;
  hasInstruction: (objective: LearningObjective) => boolean;
  audioAvailable: (reference: JapaneseAudio) => boolean;
  assessmentIds?: ReadonlySet<string>;
  teachingExamples?: (objective: LearningObjective) => readonly string[];
  threshold?: number;
};

const id = (value: unknown): value is string => typeof value === "string" && /^[a-z0-9][a-z0-9._:-]*$/u.test(value);
const filled = (value: unknown): value is string => typeof value === "string" && !!value.trim();
const strings = (value: unknown): value is string[] => Array.isArray(value) && value.every(filled);
const version = (value: unknown) => Number.isSafeInteger(value) && Number(value) > 0;
const date = (value: unknown): value is string => typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/u.test(value) &&
  Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value;
const statuses = ["draft", "validation_failed", "structurally_validated", "review_required", "reviewed", "approved", "published", "deprecated"];
const reviewMethods = ["human_linguistic", "human_pedagogical", "human_audio", "ai_assisted"];
const languages = ["ja", "en", "number"];
const scripts = ["hiragana", "katakana", "kanji", "japanese", "latin", "digits"];
const mediaKinds = ["audio-recognition", "word-recognition", "audio-meaning", "sound-discrimination", "listening", "dialogue-listening",
  "practical-listening", "appropriate-response", "dictation"];
const isAudioIntent = (item: AssessmentItem) => ["auditory_recognition", "listening_comprehension", "dictation"].includes(item.intent);
const fold = (text: string) => normalizeEducational(text, "gloss");
const containsExample = (value: string, example: string) => fold(example).length >= 4 && fold(value).includes(fold(example));
const duplicate = (values: string[]) => new Set(values).size !== values.length;

function publicationSchema(p: Publication | undefined, contentVersion: number) {
  return p && statuses.includes(p.state) && filled(p.provenance) && filled(p.license) && strings(p.limitations) &&
    Array.isArray(p.reviews) && p.reviews.every(review => review && filled(review.reviewer) && reviewMethods.includes(review.method) &&
      date(review.reviewedOn) && ["pass", "revise"].includes(review.decision) &&
      (review.scores === undefined || review.scores && typeof review.scores === "object" && !Array.isArray(review.scores) && Object.entries(review.scores).every(([name, score]) =>
        Object.hasOwn(rubric, name) && Number.isFinite(score) && score >= 0 && score <= rubric[name as keyof typeof rubric]))) &&
    (!p.decision || filled(p.decision.by) && date(p.decision.on)) &&
    (p.waivers === undefined || Array.isArray(p.waivers) && p.waivers.every(waiver => waiver && filled(waiver.reason) &&
      ["duplicate_prompt", "near_duplicate", "repeated_worked_example"].includes(waiver.code))) &&
    (p.blockers === undefined || strings(p.blockers) && p.blockers.every(blocker =>
      ["incorrect_japanese", "incorrect_key", "ambiguous_key", "misleading_feedback", "licensing"].includes(blocker))) &&
    (p.correction ? version(p.correction.replaces) && p.correction.replaces < contentVersion && filled(p.correction.reason) &&
      strings(p.correction.fields) && !!p.correction.fields.length : contentVersion === 1);
}

export function rubricScore(scores: NonNullable<Publication["reviews"][number]["scores"]>, distractors: boolean) {
  let points = 0;
  let maximum = 0;
  for (const [dimension, limit] of Object.entries(rubric)) {
    if (dimension === "distractors" && !distractors) continue;
    const score = scores[dimension as keyof typeof rubric];
    if (score === undefined || !Number.isFinite(score) || score < 0 || score > limit) return null;
    points += score;
    maximum += limit;
  }
  return 100 * points / maximum;
}

function sequenceIssues(item: Extract<AssessmentItem, { mode: "matching" | "ordering" }>, add: (code: string, detail: string) => void) {
  if (!strings(item.tiles) || item.tiles.length < 2 || item.tiles.length > 16 || !strings(item.sequence) ||
      item.alternatives !== undefined && (!Array.isArray(item.alternatives) || !item.alternatives.every(strings))) {
    add("invalid_tiles", "Supply tiles and at least one valid sequence.");
    return;
  }
  const complete = (sequence: string[]) => sequence.length === item.sequence.length &&
    !duplicate(sequence) && sequence.every(index => /^(0|[1-9]\d?)$/u.test(index) && Number(index) < item.tiles.length);
  if (item.sequence.length < 2 || ![item.sequence, ...(item.alternatives ?? [])].every(complete)) add("invalid_key", "A key references an invalid tile or repeats one.");
  if (item.mode === "matching" && (!strings(item.slots) || item.slots.length !== item.sequence.length || duplicate(item.slots.map(fold)) ||
      duplicate(item.tiles.map(fold)))) add("invalid_matching", "Each matching cue and option must be distinct.");
}

export function validateAssessment(value: unknown, context: ValidationContext): Issue[] {
  const issues: Issue[] = [];
  const add = (code: string, detail: string, severity: Issue["severity"] = "error") => issues.push({ code, severity, detail });
  if (!value || typeof value !== "object") return [{ code: "invalid_schema", severity: "error", detail: "Expected an assessment object." }];
  const item = value as AssessmentItem;
  if (![item.id, item.family, item.objective].every(id) || !version(item.version) ||
      !(semanticIntents.has(item.intent) || productionIntents.has(item.intent) || ["visual_recognition", "grammar_recognition", "auditory_recognition",
        "sentence_ordering", "kana_ordering", "reading_decoding"].includes(item.intent)) ||
      !filled(item.instruction) || !filled(item.prompt) || item.context !== undefined && !filled(item.context) ||
      !strings(item.concepts) || !item.concepts.length || !strings(item.prerequisites) ||
      !strings(item.secondarySkills) || !item.secondarySkills.every(skill => Object.hasOwn(skillLabels, skill)) ||
      ![1, 2, 3, 4, 5].includes(item.cognitiveDemand) || !["choice", "text", "matching", "ordering"].includes(item.mode) ||
      !Array.isArray(item.hints) || item.hints.length > 3 || !item.hints.every(hint => hint && filled(hint.text) && typeof hint.revealsAnswer === "boolean") ||
      !filled(item.feedback?.explanation) || !strings(item.feedback?.remediation) || !publicationSchema(item.publication, item.version)) {
    return [{ code: "invalid_schema", severity: "error", detail: "Missing or invalid assessment metadata, instruction, feedback or publication record." }];
  }
  const goal = context.objectives.get(item.objective);
  if (!goal) add("unknown_objective", item.objective);
  for (const concept of [...item.concepts, ...item.prerequisites]) if (!context.concepts.has(concept)) add("unknown_concept", concept);
  for (const target of item.feedback.remediation) if (!context.objectives.has(target)) add("unknown_remediation", target);
  if (goal) {
    if (!goal.requiredEvidence.includes(item.intent) || !item.concepts.some(concept => goal.concepts.includes(concept)))
      add("objective_mismatch", "Assessment intent or target concepts disagree with the objective.");
    if (!context.hasInstruction(goal)) add("missing_instruction", goal.id);
    for (const target of goal.remediation) if (!context.objectives.has(target)) add("unknown_remediation", target);
    for (const concept of goal.prerequisites) if (!item.prerequisites.includes(concept)) add("missing_prerequisite", concept);
    for (const concept of [...item.concepts, ...item.prerequisites])
      if (context.concepts.has(concept) && !context.introduced(goal, concept)) add("unintroduced_concept", concept);
    if (item.cognitiveDemand >= 3 && context.teachingExamples?.(goal).some(example => containsExample(item.prompt, example) || !!item.context && containsExample(item.context, example)))
      add("repeated_worked_example", "Check whether the worked example supplies the response.", "review");
  }
  const independentlyProduced = productionIntents.has(item.intent);
  if (independentlyProduced && item.mode !== "text" || ["sentence_ordering", "kana_ordering"].includes(item.intent) && item.mode !== "ordering")
    add("input_mismatch", "Independent production requires typed input. Ordering requires tiles.");
  if ((item.mode === "choice" && ![1, 2, 4, 5].includes(item.cognitiveDemand)) || independentlyProduced && item.cognitiveDemand < 3 ||
      item.cognitiveDemand === 1 && !item.hints.length) add("difficulty_mismatch", "Cognitive demand and assistance do not match the format.");

  let keys: string[] = [];
  if (item.mode === "choice") {
    if (!Array.isArray(item.options) || item.options.length < 2 || item.options.length > 8 ||
        !item.options.every(option => option && id(option.id) && filled(option.text))) add("invalid_options", "Provide 2–8 labelled options.");
    else {
      const options = item.options;
      if (duplicate(options.map(option => fold(option.text))) || duplicate(options.map(option => option.id))) add("duplicate_options", "Options must be distinct after normalisation.");
      keys = item.options.filter(option => option.id === item.correct).map(option => option.text);
      if (keys.length !== 1) add("invalid_key", "Exactly one option ID must be keyed.");
      if (!Array.isArray(item.distractors) || item.distractors.length !== options.length - 1 ||
          !item.distractors.every(option => option && option.id !== item.correct && options.some(other => other.id === option.id && other.text === option.text) &&
            filled(option.explanation) && mistakeCategories.includes(option.mistake) &&
            ["semantic", "visual", "phonological", "grammatical", "morphological", "contextual"].includes(option.category)) ||
          duplicate(item.distractors.map(option => option.id))) add("invalid_distractors", "Explain each non-key option individually.");
      else for (const option of item.distractors) if (option.concept && !context.concepts.has(option.concept)) add("unknown_concept", option.concept);
    }
  } else if (item.mode === "text") {
    const forms = [item.answer, ...(Array.isArray(item.alternatives) ? item.alternatives : [])];
    const formIsValid = (form: typeof item.answer) => form && filled(form.text) && form.text.length <= 240 && languages.includes(form.language) &&
      scripts.includes(form.script) && fitsScript(normalizeEducational(form.text, item.normalization), form.script) &&
      (form.language === "ja" ? form.script === "latin" ? item.intent === "reading_decoding" : form.script !== "digits"
        : form.script === (form.language === "en" ? "latin" : "digits"));
    if (!strings(item.languages) || !item.languages.length || !item.languages.every(language => languages.includes(language)) ||
        !strings(item.scripts) || !item.scripts.length || !item.scripts.every(script => scripts.includes(script)) ||
        !["strict", "sentence", "gloss", "latin_reading"].includes(item.normalization) || !["closed", "uncertain"].includes(item.fallback) ||
        !item.constraints || typeof item.constraints !== "object" || Array.isArray(item.constraints) ||
        !Object.entries(item.constraints).every(([name, value]) => name === "polarity" ? ["affirmative", "negative"].includes(value)
          : name === "register" ? ["polite", "plain"].includes(value) : name === "tense" ? ["past", "nonpast"].includes(value)
          : ["construction", "meaning"].includes(name) && filled(value)) ||
        !Array.isArray(item.alternatives) || !forms.every(form => formIsValid(form) && item.languages.includes(form.language) && item.scripts.includes(form.script)) ||
        !Array.isArray(item.known) || !item.known.every(entry => entry && filled(entry.text) && filled(entry.explanation) &&
          ["partial", "incorrect"].includes(entry.verdict) && (!entry.mistake || mistakeCategories.includes(entry.mistake)) &&
          (entry.semantic === undefined || typeof entry.semantic === "boolean") && (!entry.missing || strings(entry.missing) &&
            entry.missing.every(skill => Object.hasOwn(skillLabels, skill))))) add("invalid_answer_policy", "Check answer forms, declared scripts and languages, and feedback patterns.");
    else {
      keys = forms.map(form => form.text);
      const normalize = (text: string) => normalizeEducational(text, item.normalization);
      if (duplicate(keys.map(normalize)) || duplicate(item.known.map(entry => normalize(entry.text))) ||
          item.known.some(entry => keys.some(key => normalize(key) === normalize(entry.text)))) add("conflicting_answer_policy", "An answer or diagnostic duplicates another.");
      if ((independentlyProduced && item.languages.some(language => language !== "ja")) ||
          (item.intent === "kanji_production" && item.scripts.some(script => script !== "kanji")) ||
          (!semanticIntents.has(item.intent) && item.normalization === "gloss")) add("language_mismatch", "The permitted answer mode defeats the objective.");
      if (item.fallback === "closed" && ["sentence_production", "practical_response"].includes(item.intent))
        add("closed_open_response", "An open response must allow unverified alternatives.");
      for (const entry of item.known) if (entry.concept && !context.concepts.has(entry.concept)) add("unknown_concept", entry.concept);
    }
  } else sequenceIssues(item, add);

  if (item.media !== undefined && (!item.media || item.media.required !== true || !mediaKinds.includes(item.media.kind) ||
      !filled(item.media.transcript) || !filled(item.media.meaning))) add("invalid_media", "Missing audio metadata.");
  if (isAudioIntent(item) || item.media) {
    const audio = item.media?.exercise;
    if (!audio || audio.optional || audio.kind !== item.media?.kind || !audio.audio ||
        audio.dialogue !== undefined && (!Array.isArray(audio.dialogue.lines) || audio.dialogue.lines.length < 2) ||
        ![audio.audio, ...(audio.dialogue?.lines.map(line => line?.audio) ?? [])].every(clip =>
          clip && reviewedAudio(clip) && clip.source !== "device" && filled(clip.provenance) && context.audioAvailable(clip)))
      add("missing_audio", "Required, independently reviewed audio must resolve in the asset inventory.");
    const source = item.media?.transcript;
    if (filled(source) && [item.prompt, item.context ?? ""].some(value => containsExample(value, source) || fold(value) === fold(source))) add("transcript_leak", "The transcript appears before assessment.");
  }
  if (keys.some(key => item.hints.some(hint => !hint.revealsAnswer && (containsExample(hint.text, key) || fold(hint.text) === fold(key)))))
    add("hint_leak", "A hint reveals the answer without marking the response as assisted.");
  if (keys.some(key => [item.prompt, item.context ?? ""].some(value => fold(value) === fold(key))) &&
      !["semantic_recognition", "semantic_recall"].includes(item.intent)) add("answer_leak", "The displayed prompt or context consists of the response.");
  if (item.publication.blockers?.length) for (const blocker of item.publication.blockers) add("review_blocker", blocker);
  return issues;
}

export function validateInstruction(activity: InstructionalActivity, context: ValidationContext): Issue[] {
  const issues: Issue[] = [];
  const goal = context.objectives.get(activity.objective);
  if (!id(activity.id) || !version(activity.version) || !goal || !Array.isArray(activity.blocks) || !activity.blocks.length ||
      !activity.blocks.every(block => block && filled(block.title) && ["explanation", "contrast", "summary", "example", "dialogue", "passage",
        "listening", "speaking", "kana", "vocabulary", "kanji", "grammar", "conjugation", "table", "sound-comparison", "word-scene"].includes(block.kind)) ||
      !strings(activity.introduces) || !strings(activity.prerequisites) || !strings(activity.followUp) ||
      !publicationSchema(activity.publication, activity.version)) {
    return [{ code: "invalid_instruction", severity: "error", detail: activity.id }];
  }
  if (goal) for (const concept of [...activity.introduces, ...activity.prerequisites])
    if (!context.concepts.has(concept) || !context.introduced(goal, concept)) issues.push({ code: "invalid_instruction_reference", severity: "error", detail: concept });
  for (const target of activity.followUp ?? [])
    if (!context.assessmentIds?.has(target)) issues.push({ code: "unknown_follow_up", severity: "error", detail: target });
  return issues;
}

export function publicationIssues(item: AssessmentItem, context: ValidationContext, structural = validateAssessment(item, context)): Issue[] {
  if (structural.some(issue => issue.severity === "error")) return structural;
  const { publication: p } = item;
  const required = ["human_linguistic", "human_pedagogical", ...(item.media ? ["human_audio"] : [])];
  const latest = [...p.reviews].sort((a, b) => b.reviewedOn.localeCompare(a.reviewedOn));
  const review = latest.find(review => review.method === "human_pedagogical");
  const reasons = structural.filter(issue => !(review?.decision === "pass" && p.waivers?.some(waiver => waiver.code === issue.code)));
  const add = (code: string, detail: string) => reasons.push({ code, severity: "review", detail });
  if (p.state !== "published" || !p.decision) add("unpublished", "Publication requires a recorded decision on this version.");
  for (const method of required) if (latest.find(review => review.method === method)?.decision !== "pass")
    add("missing_review", method);
  if (p.decision && latest.some(review => review.method !== "ai_assisted" && review.reviewedOn > p.decision!.on))
    add("stale_decision", "The publication decision predates a required review.");
  const score = review?.scores && rubricScore(review.scores, item.mode === "choice");
  if (score == null || score < (context.threshold ?? 90)) add("rubric", "A complete human rubric must meet the publication threshold.");
  return reasons;
}

export function validateBank(items: AssessmentItem[], context: ValidationContext) {
  const signatures = new Map<string, string>();
  const near = new Map<string, string>();
  const counts = new Map<string, number>();
  for (const item of items) {
    const key = item.id + "@" + item.version;
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return items.map(item => {
    const issues = validateAssessment(item, context);
    const key = item.id + "@" + item.version;
    if ((counts.get(key) ?? 0) > 1) issues.push({ code: "duplicate_id", severity: "error", detail: key });
    if (!issues.some(issue => issue.code === "invalid_schema")) {
      const signature = [item.intent, fold(item.prompt), fold(item.context ?? ""), item.media?.transcript ?? "",
        [...item.concepts].sort().join(",")].join("|");
      const first = signatures.get(signature);
      if (first && first !== item.id) issues.push({ code: "duplicate_prompt", severity: "review", detail: first });
      else signatures.set(signature, item.id);
      const family = [item.family, fold(item.prompt).replace(/\p{Number}+|[「『“].+?[」』”]/gu, "#"), fold(item.context ?? ""),
        item.media?.transcript ?? ""].join("|");
      const close = near.get(family);
      if (close && close !== item.id && !first) issues.push({ code: "near_duplicate", severity: "review", detail: close });
      else near.set(family, item.id);
    }
    return { item, issues };
  });
}
