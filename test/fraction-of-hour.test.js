'use strict';
/* Regression tests 2026-12-31: fraction-of-an-hour durations.
   "three quarters of an hour" / "half of an hour" / "a third of an
   hour" fell through to "an hour" = 60, and "three-quarter hour"
   matched the bare quarter-hour rule = 15. The hour unit must sit
   right after the fraction (Doubao + Qwen critique): fractions of
   people and clock phrases never become durations. */
const test = require('node:test');
const assert = require('node:assert');
const { parseNeed } = require('../runtime.js');

test('fraction of an hour parses as the fraction', () => {
  assert.strictEqual(parseNeed('8 people, three quarters of an hour').minutes, 45);
  assert.strictEqual(parseNeed('8 people, three-quarters of an hour').minutes, 45);
  assert.strictEqual(parseNeed('8 people, three-quarter hour').minutes, 45);
  assert.strictEqual(parseNeed('8 people, three quarters hour').minutes, 45);
  assert.strictEqual(parseNeed('8 people, half of an hour').minutes, 30);
  assert.strictEqual(parseNeed('8 people, a third of an hour').minutes, 20);
  assert.strictEqual(parseNeed('8 people, one-third hour').minutes, 20);
  assert.strictEqual(parseNeed('8 people, two thirds of an hour').minutes, 40);
  assert.strictEqual(parseNeed('8 people, two-thirds of an hour').minutes, 40);
});

test('fractions of people and clock phrases stay out', () => {
  assert.strictEqual(parseNeed('8 people, three quarters of us, one hour').minutes, 60);
  assert.strictEqual(parseNeed('8 people, half of us are shy, 30 minutes').minutes, 30);
  assert.strictEqual(parseNeed('8 people, a quarter of the people are shy').minutes, null);
  assert.strictEqual(parseNeed('8 people, half past three').minutes, null);
  assert.strictEqual(parseNeed('8 people, quarter to four').minutes, null);
});
