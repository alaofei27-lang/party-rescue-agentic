'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { parseNeed, runNetwork } = require('../runtime.js');

/* Bug 2026-12-30: natural headcount idioms parsed as null and silently
   fell back to the form default; one denied shy mention vetoed the whole
   shy-friendly constraint; fractional hours were null or 4x. */

test('headcount idioms parse instead of falling back to the form', () => {
  for (const [text, players] of [
    ['party of 8, mystery, 30 minutes', 8],
    ['group of eight, chill', 8],
    ["we're 8, chaos, 90 minutes", 8],
    ['we are eight, chaos', 8],
    ['a table of 8, chill, 20 minutes', 8],
    ['team of 8, chaos', 8],
    ['table for 8, chill', 8],
    ['headcount is 8, chill', 8],
    ['8ish people, chill', 8],
    ['six to eight people, chill, 20 minutes', 7], // averages like 6-8
  ]) assert.strictEqual(parseNeed(text).players, players, text);
});

test('headcount traps never become player counts (Gemini + Doubao)', () => {
  for (const text of [
    'table for 8pm, chill',
    'table for 8 pm, chill',
    'party of 8-year-olds',
    'headcount is 80%',
    '8ish minutes',
    'table of contents',
    'we are 8-bit enthusiasts',
    'group of eight planets',
  ]) assert.strictEqual(parseNeed(text).players, null, text);
  // A real headcount elsewhere still wins over the trap.
  assert.strictEqual(parseNeed('we are 8 minutes late, 6 people, chill').players, 6);
});

test('shy negation is clause-scoped, not a whole-text veto', () => {
  for (const text of [
    'not shy, but two introverts, 6 people, chill, 20 minutes',
    'two shy, rest not shy, 6 people',
    'not introverted, but one shy person, 6 people, chill',
    '不社恐，但有两个人害羞，6个人，安静，20分钟',
    '不社恐但有两个人害羞，6个人',
  ]) assert.ok(parseNeed(text).constraints.includes('shy-friendly'), text);
  for (const text of [
    'not shy at all, 6 people, chill, 20 minutes',
    'no introverts, 6 people, chaos',
    '没有一个是内向的，6个人',
    'unshy crowd, 6 people, chaos',
    "shyness isn't an issue, 6 people",
  ]) assert.ok(!parseNeed(text).constraints.includes('shy-friendly'), text);
});

test('fractional hours parse at face value, clock phrases do not', () => {
  for (const [text, minutes] of [
    ['6 people, half hour', 30],
    ['6 people, a half hour', 30],
    ['6 people, half-hour', 30],
    ['6 people, quarter of an hour', 15],
    ['6 people, quarter hour', 15],
    ['6 people, an hour and a half', 90],
    ['6个人，半个钟', 30],
  ]) assert.strictEqual(parseNeed(text).minutes, minutes, text);
  assert.strictEqual(parseNeed('6 people, half an hourglass').minutes, null);
  assert.strictEqual(parseNeed('6 people, quarter past eight, 30 minutes').minutes, 30);
});

test('end to end: party of 8 text overrides the form default', () => {
  const r = runNetwork({ players: 6, vibe: 'icebreaker', minutes: 45, energy: 'medium',
    text: 'party of 8, chaos, 90 minutes, no drinking', constraints: [] }, [], []);
  assert.strictEqual(r.need.players, 8);
  assert.ok(!r.recommendation.game.drinking);
});
