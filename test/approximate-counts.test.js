'use strict';
/* Regression tests 2026-12-30: approximate counts were null or invented.
   "eight or so people" was null while digit "8 or so people" counted;
   "two dozen people" / "a couple dozen friends" parsed as 12 (only the
   bare dozen matched); Chinese 十几个人/二十几个人/三十多个人/十来个人/
   十多人/一百多个人 and digit 20多个人 were null or the bare tens,
   while vague 几十个人/几百人 invented exact 10/100 from the 十/百
   inside. Durations likewise: 十几分钟/三十多分钟 null, 一个多小时/
   半个多小时 null （多 broke every hour pattern), 两三个小时 took the
   upper bound 180 while "2-3 hours" averaged to 150.
   Gemini + Doubao critique: anchor to a people/time noun （十几分钟 is
   a duration, 十几岁 an age, "two dozen wings" / "eight or so rounds"
   never count), 十多/十来 sit just past ten (~12) not at the 十几
   midpoint, 半个多小时 is just past half (35), vague 几十 stays null. */
const test = require('node:test');
const assert = require('node:assert');
const { parseNeed } = require('../runtime.js');

test('word-number "or so" counts like the digit form', () => {
  assert.strictEqual(parseNeed('eight or so people').players, 8);
  assert.strictEqual(parseNeed('ten or so friends, chill').players, 10);
  assert.strictEqual(parseNeed('eight or so of us').players, 8);
  assert.strictEqual(parseNeed('eight or so rounds').players, null);
});

test('counted dozens multiply, anchored to people', () => {
  assert.strictEqual(parseNeed('two dozen people').players, 24);
  assert.strictEqual(parseNeed('three dozen guests').players, 36);
  assert.strictEqual(parseNeed('a couple dozen friends').players, 24);
  assert.strictEqual(parseNeed('a dozen people').players, 12);
  assert.strictEqual(parseNeed('half a dozen friends').players, 6);
  assert.strictEqual(parseNeed('two dozen wings').players, null);
});

test('Chinese approximate headcounts estimate, anchored to people', () => {
  assert.strictEqual(parseNeed('十几个人').players, 15);
  assert.strictEqual(parseNeed('二十几个人').players, 25);
  assert.strictEqual(parseNeed('三十多个人').players, 35);
  assert.strictEqual(parseNeed('十来个人').players, 12);
  assert.strictEqual(parseNeed('十多人').players, 12);
  assert.strictEqual(parseNeed('二十来个人').players, 22);
  assert.strictEqual(parseNeed('一百多个人').players, 105);
  assert.strictEqual(parseNeed('20多个人').players, 25);
  assert.strictEqual(parseNeed('十几个朋友').players, 15);
  assert.strictEqual(parseNeed('十几岁').players, null);
});

test('vague 几十/几百 stay null instead of inventing 10/100', () => {
  assert.strictEqual(parseNeed('几十个人').players, null);
  assert.strictEqual(parseNeed('几百人').players, null);
  assert.strictEqual(parseNeed('好几十人').players, null);
  assert.strictEqual(parseNeed('几个人').players, null);
});

test('approximate durations estimate like headcounts', () => {
  assert.strictEqual(parseNeed('十几分钟').minutes, 15);
  assert.strictEqual(parseNeed('三十多分钟').minutes, 35);
  assert.strictEqual(parseNeed('十来分钟').minutes, 12);
  assert.strictEqual(parseNeed('十几分钟').players, null);
});

test('X个多小时 and adjacent-numeral ranges', () => {
  assert.strictEqual(parseNeed('一个多小时').minutes, 75);
  assert.strictEqual(parseNeed('两个多小时').minutes, 135);
  assert.strictEqual(parseNeed('半个多小时').minutes, 35);
  assert.strictEqual(parseNeed('两三个小时').minutes, 150);
  assert.strictEqual(parseNeed('三四个小时').minutes, 210);
  assert.strictEqual(parseNeed('2-3 hours').minutes, 150);
});
