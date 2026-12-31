'use strict';
/* Regression tests 2026-12-31: hyphenated duration adjectives and
   quarter tails. "90-minute game" / "2-hour game" / "two-hour game" /
   "ninety-minute game" parsed as null (unit patterns demanded
   whitespace and the plural), "three-quarter-hour" matched the bare
   quarter-hour rule = 15, "an hour and a quarter" stayed 60 and
   "an hour and three quarters" read the bare tail "three" as
   3 minutes = 63. Ages ("2-hour-old cake"), "last-minute" and
   "45 minimum" must stay out (Doubao + Qwen critique). */
const test = require('node:test');
const assert = require('node:assert');
const { parseNeed } = require('../runtime.js');

test('hyphenated duration adjectives parse', () => {
  assert.strictEqual(parseNeed('6 people, 90-minute game').minutes, 90);
  assert.strictEqual(parseNeed('6 people, a 45-minute game').minutes, 45);
  assert.strictEqual(parseNeed('6 people, 90-min game').minutes, 90);
  assert.strictEqual(parseNeed('6 people, 2-hour game').minutes, 120);
  assert.strictEqual(parseNeed('6 people, two-hour game').minutes, 120);
  assert.strictEqual(parseNeed('6 people, ninety-minute game').minutes, 90);
  assert.strictEqual(parseNeed('6 people, forty-five-minute game').minutes, 45);
  assert.strictEqual(parseNeed('6 people, forty-five minute game').minutes, 45);
  assert.strictEqual(parseNeed('6 people, three-quarter-hour game').minutes, 45);
  assert.strictEqual(parseNeed('6 people, quarter-hour game').minutes, 15);
});

test('quarter tails sum onto the hour phrase', () => {
  assert.strictEqual(parseNeed('6 people, an hour and a quarter').minutes, 75);
  assert.strictEqual(parseNeed('6 people, an hour and three quarters').minutes, 105);
  assert.strictEqual(parseNeed('6 people, two hours and a quarter').minutes, 135);
  assert.strictEqual(parseNeed('6 people, 2 hours and three quarters').minutes, 165);
  assert.strictEqual(parseNeed('6 people, an hour and a half').minutes, 90);
  // No quarter(s), no fraction: the bare minute tail still applies.
  assert.strictEqual(parseNeed('6 people, an hour and three').minutes, 63);
});

test('ages, idioms and lookalikes stay out', () => {
  assert.strictEqual(parseNeed('6 people, last-minute game').minutes, null);
  assert.strictEqual(parseNeed('6 people, 2-hour-old cake').minutes, null);
  assert.strictEqual(parseNeed('6 people, two-hour-old cake').minutes, null);
  assert.strictEqual(parseNeed('6 people, 45 minimum').minutes, null);
  assert.strictEqual(parseNeed('6 people, 30-45 minutes').minutes, 38);
});
