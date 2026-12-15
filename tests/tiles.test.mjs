import assert from "node:assert/strict";
import { test } from "node:test";
import { scramble, wordTiles, readingSentence } from "../src/tiles.ts";
import { plan, fresh, answer } from "../src/kana.ts";

test("tile shuffling keeps repeated characters and never starts solved", () => {
  for (const parts of [wordTiles("こころ", "kokoro"), wordTiles("あ", "a"), readingSentence("山", "やま")]) {
    for (const random of [() => .999, () => 0, Math.random]) {
      const bank = scramble(parts, random);
      assert.notEqual(bank.join(""), parts.join(""));
      assert.deepEqual(bank.sort(), [...parts].sort());
    }
  }
});

test("missed arrangements persist in saved character sessions and return for review", () => {
  for (const glyph of ["あ", "ア", "山", "氵"]) {
    const pool = [{glyph}];
    let p = plan(pool, fresh, 0);
    while (p.session.queue[0].skill !== "arrange") p = answer(p, true, 0);
    p = answer(p, false, 0);
    p = plan(pool, JSON.parse(JSON.stringify(p)), 0);
    assert.ok(p.session.queue.some(t => t.skill === "arrange"));
    while (p.session) p = answer(p, true, 0);
    assert.equal(p.cards[glyph].skills.arrange.due, 600000);
  }
});
