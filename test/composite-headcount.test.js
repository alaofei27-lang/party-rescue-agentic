'use strict';
/* Regression tests 2026-12-30: composite headcounts were read as their
   first subgroup only ("4 adults and 2 kids" = 4, "four adults and two
   kids" = null, 4个大人2个小孩 = 4, 4大2小 = 4) and group structures
   never multiplied ("3 tables of 6" = 3, "two teams of four" = null,
   两组每组5人 = 5, 每队4人共两队 = 4). Bare leading numbers also ate
   durations: "90 seconds" = 90 players, "2-hour game" = 2, and
   "1.5 hours" backtracked out of the decimal to 1 player.
   GPT + Kimi critique: an explicit digit total outranks the breakdown
   (no double-count), multiplication needs the explicit structure
   (chairs/capacity/订三桌/两组三人 never fire), sums need two distinct
   subgroup nouns (ages and furniture never sum). */
const test = require('node:test');
const assert = require('node:assert');
const { parseNeed } = require('../runtime.js');

test('English subgroup breakdowns sum', () => {
  assert.strictEqual(parseNeed('4 adults and 2 kids, chill').players, 6);
  assert.strictEqual(parseNeed('four adults and two kids').players, 6);
  assert.strictEqual(parseNeed('6 adults, 3 children').players, 9);
  assert.strictEqual(parseNeed('4 men and 4 women').players, 8);
  assert.strictEqual(parseNeed('5 guys 3 girls').players, 8);
});

test('Chinese subgroup breakdowns sum, incl. shorthand and 各', () => {
  assert.strictEqual(parseNeed('4个大人2个小孩').players, 6);
  assert.strictEqual(parseNeed('两个大人一个孩子').players, 3);
  assert.strictEqual(parseNeed('三个男生两个女生').players, 5);
  assert.strictEqual(parseNeed('4大2小').players, 6);
  assert.strictEqual(parseNeed('四大两小').players, 6);
  assert.strictEqual(parseNeed('大人小孩各4人').players, 8);
  assert.strictEqual(parseNeed('4名成人、2名儿童').players, 6);
});

test('group structures multiply', () => {
  assert.strictEqual(parseNeed('two teams of four').players, 8);
  assert.strictEqual(parseNeed('3 tables of 6').players, 18);
  assert.strictEqual(parseNeed('two groups of five').players, 10);
  assert.strictEqual(parseNeed('3 groups of 4 people').players, 12);
  assert.strictEqual(parseNeed('split into 3 groups of 6').players, 18);
  assert.strictEqual(parseNeed('两组每组5人').players, 10);
  assert.strictEqual(parseNeed('3桌每桌6人').players, 18);
  assert.strictEqual(parseNeed('三桌，每桌六人').players, 18);
  assert.strictEqual(parseNeed('每队4人，共两队').players, 8);
});

test('explicit digit total outranks the breakdown, no double-count', () => {
  assert.strictEqual(parseNeed('8 players, 4 adults and 2 kids').players, 8);
  assert.strictEqual(parseNeed('6 people: 4 adults and 2 kids').players, 6);
  assert.strictEqual(parseNeed('8 players in two teams of four').players, 8);
  // ...but a component digit inside the composite is not a total.
  assert.strictEqual(parseNeed('group of 4 adults and 2 kids').players, 6);
});

test('furniture, capacity and loose bindings never sum or multiply', () => {
  assert.strictEqual(parseNeed('4 adults and 2 tables').players, 4);
  assert.strictEqual(parseNeed('3 tables of 6 chairs').players, 3);
  assert.strictEqual(parseNeed('two teams of 4-6').players, null);
  assert.strictEqual(parseNeed('订三桌').players, null);
  assert.strictEqual(parseNeed('两组三人').players, 3);
  assert.strictEqual(parseNeed('每组最多五人').players, 5);
});

test('bare leading number no longer eats seconds or decimal hours', () => {
  assert.strictEqual(parseNeed('90 seconds').players, null);
  assert.strictEqual(parseNeed('90-second rounds').players, null);
  assert.strictEqual(parseNeed('2-hour game for friends').players, null);
  assert.strictEqual(parseNeed('1.5 hours').players, null);
  assert.strictEqual(parseNeed('1.5 hours').minutes, 90);
  assert.strictEqual(parseNeed('8 - icebreaker night').players, 8);
});
