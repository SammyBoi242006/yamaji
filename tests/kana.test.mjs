import assert from "node:assert/strict";
import { test } from "node:test";
import paths from "../src/kana-strokes.json" with { type: "json" };
import { alphabet, kanaChart, answer, fresh, plan, status, matchesStroke, strokePoints, padPoint, acceptsReading, distractors } from "../src/kana.ts";

test("both kana charts preserve vowel columns and show every glyph once", () => {
  for (const script of ["Hiragana", "Katakana"]) {
    const all = alphabet(script);
    const sections = kanaChart(script, all);
    const lines = sections.flatMap(section => section.lines);
    assert.deepEqual(lines.flat().filter(Boolean).map(k => k.glyph).sort(), all.map(k => k.glyph).sort());
    assert.ok(lines.every(line => line.length === 5));
    const readings = line => line.map(k => k?.reading ?? "-").join(" ");
    assert.equal(readings(lines[7]), "ya - yu - yo");
    assert.equal(readings(lines[8]), "ra ri ru re ro");
    assert.equal(readings(lines[9]), "wa - - - wo");
    assert.equal(readings(lines[10]), "n - - - -");
    const filtered = kanaChart(script, all.filter(k => k.reading === "yu"));
    assert.equal(readings(filtered[0].lines[0]), "- - yu - -");
  }
});

const day = 86400000;
test("pad coordinates share the rendered bounds, including fractional sizes", () => {
  for (const [width, height] of [[262, 262], [225.5, 226], [194, 194]]) {
    assert.deepEqual(padPoint(0, 0, width, height), { x: 0, y: 0 });
    assert.deepEqual(padPoint(width, height, width, height), { x: 109, y: 109 });
    const point = padPoint(49, 83, width, height);
    assert.ok(Math.abs(point.x * width / 109 - 49) < 0.001);
    assert.ok(Math.abs(point.y * height / 109 - 83) < 0.001);
  }
});

test("listening confusion is retained and reviewed independently", () => {
  const letters = alphabet("Katakana");
  let progress = plan(letters, fresh, 0);
  while (progress.session.queue[0].skill !== "listen") progress = answer(progress, true, 0);
  const { glyph } = progress.session.queue[0];
  progress = answer(progress, false, 0, "ア");
  while (progress.session) progress = answer(progress, true, 0);
  const card = progress.cards[glyph];
  assert.equal(card.skills.listen.confusedWith, "ア");
  assert.equal(card.skills.listen.due, 600000);
  assert.equal(card.skills.write.due, day);
  const review = plan(letters, progress, 600000);
  assert.deepEqual(review.session.queue.filter(t => t.glyph === glyph).map(t => t.skill), ["listen", "dictation"]);
  const target = letters.find(item => item.glyph === glyph);
  assert.equal(distractors(target, letters, "ア")[0].glyph, "ア");
});

test("answers accept romaji variants and choices avoid ambiguous sounds", () => {
  const letters = alphabet("Hiragana");
  const shi = letters.find(k => k.glyph === "し");
  assert.ok(acceptsReading(shi, " ＳＨＩ ", false));
  assert.ok(acceptsReading(shi, "si", false));
  assert.ok(!acceptsReading(shi, "su", false));
  for (const letter of letters) {
    const options = [letter, ...distractors(letter, letters)];
    assert.equal(new Set(options.map(k => k.sound)).size, 4);
    assert.equal(new Set(options.map(k => k.reading)).size, 4);
  }
});
for (const script of ["Hiragana", "Katakana"]) {
  const letters = alphabet(script);
  test(script + " has complete, directional guides for every character", () => {
    assert.equal(new Set(letters.map(k => k.glyph)).size, 84);
    for (const item of letters) {
      assert.ok(item.reading && item.sound && paths[item.base]?.length);
      for (const path of paths[item.base]) {
        const guide = strokePoints(path, !!item.example);
        assert.ok(matchesStroke(guide, guide), item.glyph);
        assert.ok(!matchesStroke(guide, [...guide].reverse()), item.glyph);
        assert.ok(!matchesStroke(guide, [guide[0], guide[0]]));
      }
    }
  });

  test(script + " progresses through all groups and interleaves spaced reviews", () => {
    let progress = fresh;
    for (let i = 0; i < 21; i++) {
      const now = day * i;
      progress = plan(letters, progress, now);
      const { group, reviews, queue } = progress.session;
      assert.equal(group.length, 4);
      assert.equal(reviews.length, i ? 2 : 0);
      for (const glyph of group) {
        assert.deepEqual(queue.filter(t => t.glyph === glyph).map(t => t.skill), ["study", "write", "read", "arrange", "listen", "recall"]);
        assert.equal(status(progress.cards[glyph], now), "Learning");
      }
      for (const task of queue) progress = answer(progress, true, now);
      assert.equal(progress.session, undefined);
      for (const glyph of group) {
        assert.equal(status(progress.cards[glyph], now), "Learning");
        assert.equal(status(progress.cards[glyph], now + day), "Review");
      }
    }
    const review = plan(letters, progress, 22 * day).session;
    assert.equal(review.group.length, 0);
    assert.equal(review.reviews.length, 4);
  });
}

test("missed recalls stay in the active lesson across restarts and return for early review", () => {
  const letters = alphabet("Hiragana");
  let progress = plan(letters, fresh, 0);
  while (progress.session.queue.length > 1) progress = answer(progress, true, 0);
  const task = progress.session.queue[0];
  for (let i = 0; i < 4; i++) progress = answer(progress, false, 0);
  assert.equal(progress.session.queue.length, 2);
  progress = plan(letters, JSON.parse(JSON.stringify(progress)), 500);
  assert.equal(status(progress.cards[task.glyph], 500), "Learning");
  progress = answer(progress, true, 500);
  assert.deepEqual(progress.session.queue, [task]);
  progress = answer(progress, true, 500);
  assert.equal(progress.cards[task.glyph].due, 600500);
  assert.deepEqual(plan(letters, progress, 600500).session.reviews, [task.glyph]);
});

test("mastery requires spaced passes in every skill and a lapse reopens learning", () => {
  const letters = alphabet("Hiragana").slice(0, 4);
  let progress = fresh;
  function session(now, miss = false) {
    progress = plan(letters, progress, now);
    if (miss) progress = answer(progress, false, now);
    while (progress.session) progress = answer(progress, true, now);
  }
  const glyph = letters[0].glyph;
  session(0);
  session(100);
  session(200);
  assert.equal(progress.cards[glyph].skills.write.level, 1);
  assert.equal(status(progress.cards[glyph], 200), "Learning");
  for (const when of [day, 2 * day, 4 * day]) {
    session(when);
    assert.equal(status(progress.cards[glyph], when), "Learning");
  }
  session(5 * day);
  assert.equal(status(progress.cards[glyph], 5 * day), "Learned");
  assert.equal(status(progress.cards[glyph], 11 * day), "Review");
  session(11 * day, true);
  assert.equal(status(progress.cards[glyph], 11 * day), "Learning");
  session(11 * day + 600000);
  assert.equal(progress.cards[glyph].skills.write.level, 1);
});
