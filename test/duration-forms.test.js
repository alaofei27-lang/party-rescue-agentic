'use strict';
/* Regression tests 2026-12-30: Chinese X个小时 was null (两个小时),
   1个小时 was grabbed as 1 player, 三个半小时 fell through to 30,
   hour+minute compounds only summed digit+digit ("an hour and fifteen
   minutes" was 15), and 1h30/45m shorthand was null.
   GPT + Doubao critique: 两小时半 = 150, bare 分 is a score unless it
   follows an hour phrase, 45m meters is not minutes, zero shorthand
   is not a duration. */
const test = require('node:test');
const assert = require('node:assert');
const { parseNeed } = require('../runtime.js');

test('Chinese X个小时 parses, both orders, players not stolen', () => {
  assert.strictEqual(parseNeed('两个小时，6个人').minutes, 120);
  assert.strictEqual(parseNeed('1个小时，6个人').minutes, 60);
  assert.strictEqual(parseNeed('1个小时，6个人').players, 6);
  assert.strictEqual(parseNeed('6个人，2个小时').players, 6);
  assert.strictEqual(parseNeed('6个人，2个小时').minutes, 120);
  assert.strictEqual(parseNeed('1个人，2小时').players, 1);
  assert.strictEqual(parseNeed('1个人，2小时').minutes, 120);
});

test('Chinese half-hour placement: X个半小时 and X小时半 are X.5h', () => {
  assert.strictEqual(parseNeed('三个半小时，6个人').minutes, 210);
  assert.strictEqual(parseNeed('一个半小时，6个人').minutes, 90);
  assert.strictEqual(parseNeed('两小时半，6个人').minutes, 150);
  assert.strictEqual(parseNeed('6人，半小时').minutes, 30);
});

test('hour+minute compounds sum in word and Chinese forms', () => {
  assert.strictEqual(parseNeed('an hour and fifteen minutes, 6 people').minutes, 75);
  assert.strictEqual(parseNeed('two hours and thirty minutes, 6 people').minutes, 150);
  assert.strictEqual(parseNeed('1 hour and thirty minutes, 6 people').minutes, 90);
  assert.strictEqual(parseNeed('一小时十五分钟，6个人').minutes, 75);
  assert.strictEqual(parseNeed('1小时30分钟，6个人').minutes, 90);
});

test('bare 分 counts only after an hour phrase, alone it is a score', () => {
  assert.strictEqual(parseNeed('1小时30分，6个人').minutes, 90);
  assert.strictEqual(parseNeed('15分，6个人').minutes, null);
});

test('h/m shorthand parses with meter and zero guards', () => {
  assert.strictEqual(parseNeed('6 people, 1h30').minutes, 90);
  assert.strictEqual(parseNeed('6 people, 1h30m').minutes, 90);
  assert.strictEqual(parseNeed('6 people, 1h 30m').minutes, 90);
  assert.strictEqual(parseNeed('6 people, 2h').minutes, 120);
  assert.strictEqual(parseNeed('6 people, 1.5h').minutes, 90);
  assert.strictEqual(parseNeed('6 people, 45m').minutes, 45);
  assert.strictEqual(parseNeed('45m meters away, 6 people').minutes, null);
  assert.strictEqual(parseNeed('0m, 6 people').minutes, null);
  assert.strictEqual(parseNeed('0h, 6 people').minutes, null);
});

test('fractional-hour fallbacks unchanged by compound summing', () => {
  assert.strictEqual(parseNeed('6 people, half an hour').minutes, 30);
  assert.strictEqual(parseNeed('6 people, quarter of an hour').minutes, 15);
  assert.strictEqual(parseNeed('6 people, an hour and a half').minutes, 90);
  assert.strictEqual(parseNeed('6 people, 2 hours').minutes, 120);
});
