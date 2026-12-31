'use strict';
/* Regression tests 2026-12-31: fraction-word hours and word-minute
   tails. "two and a half hours" parsed as null, "two and a half hour"
   fell through to bare "half hour" = 30, and "two point five hours"
   grabbed "five hours" = 300. The bare word-minute tail only summed
   after "an/one hour", so "two hours fifteen" / "two hours and
   thirty" / "2 hours fifteen" dropped the tail (120, not 135/150).
   Gemini + GPT critique: the hours unit is required ("two and a half
   players" is not a duration, "half past three" is a clock), countable
   nouns block the tail ("two hours fifteen people" stays 120), and
   "two hours and a half" adds its half hour unless a dozen follows. */
const test = require('node:test');
const assert = require('node:assert');
const { parseNeed } = require('../runtime.js');

test('fraction-word hours parse as X + fraction', () => {
  assert.strictEqual(parseNeed('8 people, two and a half hours').minutes, 150);
  assert.strictEqual(parseNeed('8 people, one and a half hours').minutes, 90);
  assert.strictEqual(parseNeed('8 people, two-and-a-half hours').minutes, 150);
  assert.strictEqual(parseNeed('8 people, two and a half hour').minutes, 150);
  assert.strictEqual(parseNeed('8 people, a two-and-a-half-hour session').minutes, 150);
  assert.strictEqual(parseNeed('8 people, two and a quarter hours').minutes, 135);
  assert.strictEqual(parseNeed('8 people, one and three quarter hours').minutes, 105);
  assert.strictEqual(parseNeed('8 people, two point five hours').minutes, 150);
});

test('fraction without the hours unit is not a duration', () => {
  assert.strictEqual(parseNeed('8 people, two and a half players').minutes, null);
  assert.strictEqual(parseNeed('8 people, half past three').minutes, null);
  assert.strictEqual(parseNeed('8 people, two and a half dozen games').minutes, null);
});

test('word-minute tail sums after any hour phrase', () => {
  assert.strictEqual(parseNeed('8 people, two hours fifteen').minutes, 135);
  assert.strictEqual(parseNeed('8 people, two hours thirty').minutes, 150);
  assert.strictEqual(parseNeed('8 people, 2 hours fifteen').minutes, 135);
  assert.strictEqual(parseNeed('8 people, two hours and fifteen').minutes, 135);
  assert.strictEqual(parseNeed('8 people, two hours forty-five').minutes, 165);
  assert.strictEqual(parseNeed('8 people, two hours and a half').minutes, 150);
  assert.strictEqual(parseNeed('8 people, an hour fifteen').minutes, 75);
});

test('countable nouns and commas still block the tail', () => {
  assert.strictEqual(parseNeed('8 people, two hours fifteen people').minutes, 120);
  assert.strictEqual(parseNeed('8 people, two hours thirty players').minutes, 120);
  assert.strictEqual(parseNeed('8 people, two hours, fifteen people').minutes, 120);
});
