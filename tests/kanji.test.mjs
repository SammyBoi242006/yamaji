import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { answer, fresh, plan, status, matchesStroke, strokePoints } from "../src/kana.ts";
import { normalizeReading, prepareKanji, alternatives } from "../src/kanjiLearning.ts";

const rows = readFileSync(new URL("../supabase/migrations/20261208000000_all_levels.sql", import.meta.url), "utf8").split("\n");

test("all five levels have usable guides, readings and English meanings", () => {
  const guides = new Set(), sounds = new Set(), meanings = new Set();
  const counts = {};
  for (const row of rows) {
    const glyph = row.split("'", 3)[1];
    if (row.includes("raw.githubusercontent.com/KanjiVG")) {
      const paths = row.split("ARRAY[")[1].split("]")[0].split("'").filter(s => /^[Mm]/.test(s));
      assert.ok(paths.length, glyph);
      for (const path of paths) {
        const line = strokePoints(path, false, true);
        assert.ok(line.length > 1 && matchesStroke(line, line), glyph + path);
      }
      guides.add(glyph);
    }
    if (!/openjlpt-kanji|kanjidic2/.test(row)) continue;
    if (/'(on|kun)'/.test(row) && normalizeReading(row.split("'")[3])) sounds.add(glyph);
    if (row.includes("'en'")) meanings.add(glyph);
  }
  for (const row of rows) {
    const match = row.match(/^  \('(.)', '(N[1-5])', \d+, .*'(openjlpt-kanji|kanjidic2)'/u);
    if (!match) continue;
    const [, glyph, level] = match;
    assert.ok(guides.has(glyph) && sounds.has(glyph) && meanings.has(glyph), glyph);
    counts[level] = (counts[level] ?? 0) + 1;
  }
  assert.deepEqual(counts, { N5:84, N4:169, N3:387, N2:398, N1:1642 });
});

test("kanji choices avoid duplicate meanings and homophones, prioritize past confusion", () => {
  const example = (term, reading, meaning) => prepareKanji({ term, reading, meaning });
  const target = example("生", "セイ、い.きる", "life, birth");
  assert.ok(target.readings.includes(normalizeReading("IKIRU")));
  const pool = [target, example("青","あお、セイ","blue"), example("命","いのち","life"), example("川","かわ","river"), example("山","やま","mountain")];
  assert.deepEqual(alternatives(target, pool, new Set(), "せい", "山").map(k => k.glyph), ["山","川"]);
});

test("a partial final lesson keeps due reviews, requires spaced evidence and can resume", () => {
  const letters = [..."日月火水木"].map(glyph => ({glyph}));
  let progress = plan(letters, fresh, 0);
  assert.equal(progress.session.group.length, 4);
  while (progress.session) progress = answer(progress, true, 0);
  const day = 86400000;
  progress = plan(letters, progress, day);
  assert.deepEqual(progress.session.group, ["木"]);
  assert.equal(progress.session.reviews.length, 2);
  assert.ok(progress.session.queue.some(t => t.skill === "dictation"));
  assert.equal(plan(letters, progress, day), progress);
  while (progress.session) progress = answer(progress, true, day);
  assert.equal(status(progress.cards.日, day), "Learning");
});
