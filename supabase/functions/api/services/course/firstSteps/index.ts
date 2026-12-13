import { authorFirstSteps, type FirstStepsUnit } from "./edition.ts";
import { sectionAuthor } from "./sectionAuthor.ts";
import { unit3, unit4, unit5, unit6 } from "./sectionHiragana.ts";
import { unit7, unit8, unit9 } from "./sectionTiming.ts";
import { unit10, unit11, unit12, unit13 } from "./sectionKatakana.ts";
import { unit14 } from "./sectionPractical.ts";
import { unit1 } from "./unit1.ts";
import { unit2 } from "./unit2.ts";

const originalUnits: FirstStepsUnit[] = [
  { id: "first-sounds", title: "Your First Japanese Sounds", outcome: "Recognise and use the five basic Japanese vowel sounds.", nodes: unit1 },
  { id: "first-words", title: "Building Your First Words", outcome: "Read, recognise and write the first ten hiragana.", nodes: unit2 },
];
export const firstSteps = authorFirstSteps(originalUnits);
const author = sectionAuthor();
export const firstStepsUnits = [...originalUnits,
  ...[unit3, unit4, unit5, unit6, unit7, unit8, unit9, unit10, unit11, unit12, unit13, unit14].map(build => build(author))];
export const firstStepsVocabulary = author.vocabulary;
export const sectionOne = authorFirstSteps(firstStepsUnits, { version: 2, audio: [...author.audio.values()], vocabulary: firstStepsVocabulary });
