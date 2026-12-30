'use strict';
/* Regression tests 2026-12-30: range phrasings beyond the hyphen parsed
   as the upper bound only ("6 to 8 people" = 8, 六到八个人 = 8), a
   duration range at the start hijacked the headcount ("60-90 minutes"
   = 60 players, "1-2 hours" = 1), and "45 minutes to an hour" summed
   to 105 as a compound. Gemini + Doubao critique: clock/score/age/
   drink ranges never become headcounts, "twenty-one people" must not
   split into a 20-to-1 range, open bounds ("up to 2 hours") are not
   ranges, and hour ranges average after scaling (1-2h = 90, not 120). */
const test = require('node:test');
const assert = require('node:assert');
const { parseNeed } = require('../runtime.js');

test('player ranges average in every separator form', () => {
  assert.strictEqual(parseNeed('6-8 people').players, 7);
  assert.strictEqual(parseNeed('6 to 8 people').players, 7);
  assert.strictEqual(parseNeed('between 6 and 8 people').players, 7);
  assert.strictEqual(parseNeed('8 or 9 people').players, 9);
  assert.strictEqual(parseNeed('six-eight people').players, 7);
  assert.strictEqual(parseNeed('between six and eight people').players, 7);
  assert.strictEqual(parseNeed('六到八个人').players, 7);
  assert.strictEqual(parseNeed('六个人到八个人').players, 7);
});

test('twenty-one is a number, not a descending range', () => {
  assert.strictEqual(parseNeed('twenty-one people').players, 21);
  assert.strictEqual(parseNeed('twenty-one to twenty-three people').players, 22);
});

test('duration ranges average, hours scaled before rounding', () => {
  assert.strictEqual(parseNeed('60-90 minutes, 8 people').minutes, 75);
  assert.strictEqual(parseNeed('60 to 90 minutes, 8 people').minutes, 75);
  assert.strictEqual(parseNeed('1-2 hours, 6 people').minutes, 90);
  assert.strictEqual(parseNeed('one to two hours, 6 people').minutes, 90);
  assert.strictEqual(parseNeed('一到两个小时，6个人').minutes, 90);
  assert.strictEqual(parseNeed('thirty to sixty minutes, 6 people').minutes, 45);
});

test('mixed-unit and idiom duration ranges are not summed', () => {
  assert.strictEqual(parseNeed('45 minutes to an hour, 6 people').minutes, 53);
  assert.strictEqual(parseNeed('an hour or two, 6 people').minutes, 90);
  assert.strictEqual(parseNeed('半小时到一小时，6个人').minutes, 45);
  // A true compound still sums.
  assert.strictEqual(parseNeed('an hour and fifteen minutes, 6 people').minutes, 75);
});

test('a leading duration range never hijacks the headcount', () => {
  assert.strictEqual(parseNeed('60-90 minutes').players, null);
  assert.strictEqual(parseNeed('1-2 hours').players, null);
  assert.strictEqual(parseNeed('60 to 90 minutes').players, null);
  // Bare leading headcount still counts when no range tail follows.
  assert.strictEqual(parseNeed('8 - icebreaker night, 60 minutes').players, 8);
});

test('clock, drink, age and open-bound traps stay out', () => {
  assert.strictEqual(parseNeed('6 to 8pm, 8 people').players, 8);
  assert.strictEqual(parseNeed('8 or 9 drinks for 6 people').players, 6);
  assert.strictEqual(parseNeed('ages 8-12, 6 people').players, 6);
  assert.strictEqual(parseNeed('2-3 beers, 6 people').players, 6);
  assert.strictEqual(parseNeed('up to 2 hours, 6 people').minutes, 120);
  assert.strictEqual(parseNeed('6 to 8pm, 8 people').minutes, null);
});
