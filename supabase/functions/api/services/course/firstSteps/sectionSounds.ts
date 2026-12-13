const glyphRows = ["あいうえお", "かきくけこ", "さしすせそ", "たちつてと", "なにぬねの", "はひふへほ", "まみむめも", "やゆよ", "らりるれろ", "わをん"];
const readingRows = ["a i u e o", "ka ki ku ke ko", "sa shi su se so", "ta chi tsu te to", "na ni nu ne no", "ha hi fu he ho",
  "ma mi mu me mo", "ya yu yo", "ra ri ru re ro", "wa o n"];
const voiced = ["がぎぐげご", "ざじずぜぞ", "だぢづでど", "ばびぶべぼ", "ぱぴぷぺぽ"];
const voicedReadings = ["ga gi gu ge go", "za ji zu ze zo", "da ji zu de do", "ba bi bu be bo", "pa pi pu pe po"];
export const asKatakana = (text: string) => text.replace(/[ぁ-ゖ]/gu, glyph => String.fromCodePoint(glyph.codePointAt(0)! + 96));
export const asHiragana = (text: string) => text.replace(/[ァ-ヶ]/gu, glyph => String.fromCodePoint(glyph.codePointAt(0)! - 96));
export const basics = Array.from(glyphRows.join(""));
export const modified = Array.from(voiced.join(""));
export const combinations = Array.from("きしちにひみりぎじびぴ", glyph => ["ゃ", "ゅ", "ょ"].map(tail => glyph + tail));
export const extensions = ["ファ", "フィ", "フェ", "フォ", "ティ", "ディ", "ウィ", "ウェ", "ウォ", "シェ", "ジェ", "チェ"];
const kanaGroups = [
  ...[...glyphRows, ...voiced].map(group => Array.from(group)), ...combinations,
  ...[...glyphRows, ...voiced].map(group => Array.from(asKatakana(group))), ...combinations.map(group => group.map(asKatakana)),
  extensions.slice(0, 4), extensions.slice(4, 6), extensions.slice(6, 9), extensions.slice(9),
];
const groupFor = new Map(kanaGroups.flatMap(group => group.map(glyph => [glyph, group] as const)));
export const sameKanaGroup = (left: string, right: string) => !!groupFor.get(left)?.includes(right);
const regular = [...glyphRows, ...voiced].flatMap((row, index) => Array.from(row, (glyph, i) => [glyph, [...readingRows, ...voicedReadings][index].split(" ")[i]] as const));
const contracted = combinations.flatMap((row, index) => row.map((glyph, i) => [glyph, ["ky", "sh", "ch", "ny", "hy", "my", "ry", "gy", "j", "by", "py"][index] + "auo"[i]] as const));
export const soundReadings = new Map<string, string>([
  ...regular, ...contracted, ...[...regular, ...contracted].map(([glyph, reading]) => [asKatakana(glyph), reading] as const),
  ...extensions.map((glyph, i) => [glyph, "fa fi fe fo ti di wi we wo she je che".split(" ")[i]] as const),
  ...[["ゃ", "small ya"], ["ゅ", "small yu"], ["ょ", "small yo"], ["っ", "small tsu"], ["ャ", "small ya"], ["ュ", "small yu"],
    ["ョ", "small yo"], ["ッ", "small tsu"], ["ー", "long-vowel mark"]] as [string, string][],
]);
const firstTen = new Set(basics.slice(0, 10));
export const soundConcept = (glyph: string) => firstTen.has(glyph) ? "course:kana:hiragana:" + soundReadings.get(glyph) :
  "course:kana:" + (/^[ァ-ヿ]/u.test(glyph) ? "katakana:" : "hiragana:") + Array.from(glyph, char => char.codePointAt(0)!.toString(16)).join("-");
export const encoding = (text: string) => Array.from(text, char => char.codePointAt(0)!.toString(16)).join("-");
export const soundRef = (glyph: string) => "n5.first-steps.kana." + (firstTen.has(glyph) ? soundReadings.get(glyph) : encoding(glyph));
export function soundTokens(text: string) {
  const chars = Array.from(text);
  const tokens: string[] = [];
  for (let i = 0; i < chars.length; i++) {
    if (i + 1 < chars.length && soundReadings.has(chars[i] + chars[i + 1])) tokens.push(chars[i] + chars[++i]);
    else if (/[\p{Script=Hiragana}\p{Script=Katakana}ー]/u.test(chars[i])) tokens.push(chars[i]);
  }
  return tokens;
}
export const ambiguousSound = (glyph: string) => "をぢづヲヂヅ".includes(glyph);
export function kanaReading(text: string) {
  const tokens = soundTokens(text);
  let reading = "";
  for (const [index, glyph] of tokens.entries()) {
    if (glyph === "ー") reading += reading.match(/[aeiou]$/u)?.[0] ?? "";
    else if (glyph === "っ" || glyph === "ッ") reading += soundReadings.get(tokens[index + 1])?.replace(/^ch/u, "t")[0] ?? "";
    else reading += soundReadings.get(glyph) ?? "";
  }
  return reading;
}
