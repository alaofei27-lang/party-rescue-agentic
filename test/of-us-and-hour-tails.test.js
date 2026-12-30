'use strict';
/* Regression tests 2026-12-30: "of us" ranges took the upper bound
   ("6-8 of us" = 8 while "6-8 people" averaged to 7); bare minute tails
   after an hour phrase were dropped ("an hour fifteen" = 60,
   "2 hours 15" = 120, "one hour fifteen minutes" = 15); Chinese
   X个钟/钟头 was null and 三个半钟头 fell through to 30; 三对情侣和我
   dropped the speaker; "twelve strangers" and "date night for two"
   were null. Gemini + Doubao critique (Hunyuan empty): a comma starts
   a new clause, a tail followed by a noun counts that noun, 八点钟 is
   a clock time not a duration, exclusion forms never add the speaker,
   and an explicit headcount beats the for-two inference. */
const test = require('node:test');
const assert = require('node:assert');
const { parseNeed } = require('../runtime.js');

test('of-us ranges average like people ranges', () => {
  assert.strictEqual(parseNeed('6-8 of us, chill').players, 7);
  assert.strictEqual(parseNeed('six to eight of us, 45 minutes').players, 7);
  assert.strictEqual(parseNeed('between 6 and 8 of us').players, 7);
  assert.strictEqual(parseNeed('between six and eight of us').players, 7);
  assert.strictEqual(parseNeed('eight to ten of us').players, 9);
  assert.strictEqual(parseNeed('6 to 8 hours, 8 people').players, 8);
});

test('bare minute tail after an hour phrase sums', () => {
  assert.strictEqual(parseNeed('8 people, an hour fifteen').minutes, 75);
  assert.strictEqual(parseNeed('8 people, an hour and fifteen').minutes, 75);
  assert.strictEqual(parseNeed('8 people, one hour fifteen minutes').minutes, 75);
  assert.strictEqual(parseNeed('8 people, 1 hour 30').minutes, 90);
  assert.strictEqual(parseNeed('8 people, 2 hours 15').minutes, 135);
  assert.strictEqual(parseNeed('8 people, 2 hours and 15 minutes').minutes, 135);
  assert.strictEqual(parseNeed('8 people, one hour').minutes, 60);
});

test('minute tail never eats a following noun or clause', () => {
  const a = parseNeed('an hour, fifteen people coming');
  assert.strictEqual(a.players, 15); assert.strictEqual(a.minutes, 60);
  const b = parseNeed('2 hours, 15 people');
  assert.strictEqual(b.players, 15); assert.strictEqual(b.minutes, 120);
  const c = parseNeed('2 hours 15 players');
  assert.strictEqual(c.players, 15); assert.strictEqual(c.minutes, 120);
  assert.strictEqual(parseNeed('1 hour 3 clues, 8 people').minutes, 60);
  assert.strictEqual(parseNeed('8 people, 2 hours 90').minutes, 120);
});

test('Chinese ge-zhong hours and ke-zhong quarters', () => {
  assert.strictEqual(parseNeed('8个人，一个钟').minutes, 60);
  assert.strictEqual(parseNeed('8个人，两个钟').minutes, 120);
  assert.strictEqual(parseNeed('8个人，一个钟头').minutes, 60);
  assert.strictEqual(parseNeed('8个人，三个半钟头').minutes, 210);
  assert.strictEqual(parseNeed('8个人，两个钟头半').minutes, 150);
  assert.strictEqual(parseNeed('8个人，一刻钟').minutes, 15);
  assert.strictEqual(parseNeed('8个人，三刻钟').minutes, 45);
  assert.strictEqual(parseNeed('8个人，八点钟开始').minutes, null);
  assert.strictEqual(parseNeed('8个人，晚上八点钟').minutes, null);
});

test('Chinese couples plus speaker, exclusion never adds', () => {
  assert.strictEqual(parseNeed('三对情侣和我').players, 7);
  assert.strictEqual(parseNeed('两对夫妻加上我').players, 5);
  assert.strictEqual(parseNeed('三对情侣不算我').players, 6);
  assert.strictEqual(parseNeed('三对情侣，除了我').players, 6);
  assert.strictEqual(parseNeed('3 couples and me').players, 7);
});

test('strangers count and for-two inference stays below explicit counts', () => {
  assert.strictEqual(parseNeed('twelve strangers').players, 12);
  assert.strictEqual(parseNeed('meetup with 8 strangers').players, 8);
  assert.strictEqual(parseNeed('date night for two, chill').players, 2);
  assert.strictEqual(parseNeed('game for two').players, 2);
  assert.strictEqual(parseNeed('双人游戏').players, 2);
  assert.strictEqual(parseNeed('8 people, two-player game').players, 8);
  const r = parseNeed('party for two hours, 8 people');
  assert.strictEqual(r.players, 8); assert.strictEqual(r.minutes, 120);
});
