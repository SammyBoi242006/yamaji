import assert from "node:assert/strict";
import { test } from "node:test";
import { toHiragana, toKatakana } from "wanakana";
import { allowsRomaji, completeKana, convertRomaji } from "../supabase/functions/_shared/kanaInput.ts";
import { cacheKey, cachePolicy, verifiedFile, planEvictions, createDownloadQueue } from "../src/audio/cachePolicy.ts";
import { createAudioFocus } from "../src/audio/focus.ts";

test("romaji keeps incomplete consonants open and produces kana without spelling correction", () => {
  for (const [raw, kana] of Object.entries({ neko: "ねこ", kyaku: "きゃく", gakkou: "がっこう", kitte: "きって",
    kanpai: "かんぱい", "shin'you": "しんよう", "shin'ya": "しんや", konnichiwa: "こんにちわ" })) {
    assert.equal(convertRomaji(raw, toHiragana), kana);
  }
  assert.equal(convertRomaji("kan", toHiragana), "かn");
  assert.equal(convertRomaji("kan", toHiragana, true), "かん");
  assert.equal(convertRomaji("gakkou", toKatakana), "ガッコウ");
  assert.equal(convertRomaji("koohii", toKatakana), "コオヒイ");
  assert.equal(completeKana(convertRomaji("ky", toHiragana, true)), false);
  assert.equal(allowsRomaji(undefined, "romaji-hiragana"), false);
});

test("cache keys are versioned, signed URLs share keys and integrity failures are rejected", () => {
  const asset = { source: "recorded", id: "opaque-17", version: 1, uri: "https://example.test/media/a.mp3?token=abc", reviewed: true, bytes: 24, md5: "xx" };
  assert.equal(cacheKey(asset), "clip-opaque-17-v1.mp3");
  assert.equal(cacheKey({ ...asset, uri: "https://example.test/media/a.mp3?token=new" }), cacheKey(asset));
  assert.notEqual(cacheKey({ ...asset, version: 2 }), cacheKey(asset));
  assert.equal(cacheKey({ ...asset, id: "../escape" }), undefined);
  assert.equal(cacheKey({ ...asset, uri: "http://example.test/a.mp3" }), undefined);
  assert.equal(verifiedFile({ bytes: 24, md5: "XX" }, asset), true);
  assert.equal(verifiedFile({ bytes: 24, md5: "bad" }, asset), false);
  assert.equal(verifiedFile({ bytes: 0 }, asset), false);
});

test("cache eviction removes expired and old assets but retains active playback leases", () => {
  const now = cachePolicy.ttl + 120;
  const files = [{ key: "expired", bytes: 10, modified: 10 }, { key: "active", bytes: 15, modified: 35 },
    { key: "recent", bytes: 8, modified: now - 10 }];
  assert.deepEqual(planEvictions(files, now, 12, new Set(["active"]), 30), { remove: ["expired", "recent"], fits: true });
  assert.deepEqual(planEvictions(files, now, 22, new Set(["active"]), 30), { remove: ["expired", "recent"], fits: false });
});

test("concurrent requests share a download and failed files can be retried", async () => {
  const enqueue = createDownloadQueue();
  let calls = 0;
  const failure = () => { calls++; return Promise.reject(new Error("network")); };
  const initial = enqueue("first", failure);
  assert.equal(enqueue("first", failure), initial);
  await assert.rejects(initial);
  assert.equal(await enqueue("first", async () => { calls++; return "asset"; }), "asset");
  assert.equal(calls, 2);
});

test("focus cancels the old provider and waits for cleanup before recording or playback", async () => {
  const focus = createAudioFocus();
  let resolve;
  let stopped = 0;
  const lease = focus.claim(() => { stopped++; return new Promise(done => { resolve = done; }); });
  const middle = focus.claim(() => { stopped++; });
  const latest = focus.claim(() => {});
  let started = false;
  void latest.ready.then(() => { started = true; });
  assert.equal(stopped, 2);
  assert.equal(lease.current(), false);
  assert.equal(middle.current(), false);
  assert.equal(latest.current(), true);
  await Promise.resolve();
  assert.equal(started, false);
  lease(); // A stale release cannot drop the latest owner.
  resolve();
  await latest.ready;
  assert.equal(started, true);
  assert.equal(latest.current(), true);
  latest();
});
