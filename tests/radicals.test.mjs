import assert from "node:assert/strict";
import { test } from "node:test";
import data from "../src/radicals.json" with { type: "json" };
import { answer, fresh, plan, status, matchesStroke, strokePoints } from "../src/kana.ts";
import { prepareKanji, radicalEntry, alternatives } from "../src/kanjiLearning.ts";

const radicals = data.map(radicalEntry).map(prepareKanji);

test("all 214 radicals have playable names, related examples and traceable strokes", () => {
  assert.equal(radicals.length, 214);
  for (const [i, item] of radicals.entries()) {
    const { number, guide, forms, paths, linkedKanji, exampleWord } = item.radical;
    assert.equal(number, i + 1);
    assert.equal(item.glyph, String.fromCodePoint(0x2f00 + i).normalize("NFKC"));
    assert.ok(item.readings[0] && item.meanings[0] && linkedKanji.length);
    assert.ok(exampleWord.meaning && exampleWord.reading);
    assert.ok([...item.glyph, ...forms, ...linkedKanji].some(k => exampleWord.term.includes(k)), item.glyph);
    assert.ok(guide === item.glyph || forms.includes(guide));
    assert.ok(paths.length);
    for (const path of paths) {
      const line = strokePoints(path, false, true);
      assert.ok(line.length > 1 && matchesStroke(line, line), item.glyph);
    }
    const options = alternatives(item, radicals, new Set(), item.readings[0]);
    assert.equal(options.length, 3);
    assert.ok(options.every(k => !k.readings.includes(item.readings[0])));
  }
});

test("radical sessions reach the final pair, then review without awarding early mastery", () => {
  let p = fresh;
  for (let i = 0; i < 214; i += 4) {
    p = plan(radicals, p, 0);
    assert.deepEqual(p.session.group, radicals.slice(i, i + 4).map(k => k.glyph));
    while (p.session) p = answer(p, true, 0);
  }
  assert.equal(Object.keys(p.cards).length, 214);
  assert.ok(Object.values(p.cards).every(c => status(c, 0) === "Learning"));
  const due = plan(radicals, p, 86400000, true);
  assert.equal(due.session.reviews.length, 4);
  assert.ok(due.session.queue.some(t => t.skill === "find"));
});
