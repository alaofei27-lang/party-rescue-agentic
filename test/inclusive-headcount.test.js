'use strict';
/* Regression tests 2026-12-30: inclusive headcount (speaker counts, couples
   double) and spotlight aversion arming the shy-friendly hard wall.
   Gemini + Doubao critique: fifth wheel adds one, vague quantifiers stay
   null, love/don't-hate performing must not trigger, reversed past neither. */
const test = require('node:test');
const assert = require('node:assert');
const { parseNeed, runNetwork } = require('../runtime.js');

test('speaker counts: me and N friends is N+1, both orders, EN + ZH', () => {
  assert.strictEqual(parseNeed('me and 5 friends, chill, 30 minutes').players, 6);
  assert.strictEqual(parseNeed('5 friends and me, chill').players, 6);
  assert.strictEqual(parseNeed('me plus five friends').players, 6);
  assert.strictEqual(parseNeed('我和5个朋友， chill').players, 6);
  assert.strictEqual(parseNeed('我带了五个朋友').players, 6);
  assert.strictEqual(parseNeed('5个朋友和我').players, 6);
});

test('couples double, fifth wheel adds one, vague stays null', () => {
  assert.strictEqual(parseNeed('2 couples, chill').players, 4);
  assert.strictEqual(parseNeed('three couples, chill').players, 6);
  assert.strictEqual(parseNeed('三对情侣').players, 6);
  assert.strictEqual(parseNeed('2 couples and a fifth wheel').players, 5);
  assert.strictEqual(parseNeed('me and a few friends, chill').players, null);
  assert.strictEqual(parseNeed('just me and my partner, chill').players, 2);
  assert.strictEqual(parseNeed('就我和我对象').players, 2);
});

test('spotlight aversion arms shy-friendly wall EN + ZH', () => {
  for (const s of ['I hate performing, no spotlight please, 8 people',
    "stage fright, don't make me perform, 8 people",
    "don't want to be center of attention, 8 people",
    'no performing, 8 people chaos', '不想表演，怕尴尬，8个人']) {
    assert.ok(parseNeed(s).constraints.includes('shy-friendly'), s);
  }
});

test('performing polarity: love / dont-hate / reversed past do not trigger', () => {
  for (const s of ['love performing, spotlight please, 8 people',
    "don't hate performing, 8 people",
    'used to hate performing, but now love the spotlight, 8 people']) {
    assert.ok(!parseNeed(s).constraints.includes('shy-friendly'), s);
  }
  // One member's aversion still protects that member even if host loves it.
  assert.ok(parseNeed('my friend hates performing, I love the spotlight, 8 people')
    .constraints.includes('shy-friendly'));
});

test('end to end: spotlight-averse chaos group never gets high-performance pick', () => {
  const out = runNetwork({ text: 'I hate performing, no spotlight, 8 people chaos 20 minutes',
    players: 6, minutes: 45, vibe: 'icebreaker', energy: 'medium', constraints: [] }, [], []);
  assert.ok(out.need.constraints.includes('shy-friendly'));
  assert.notStrictEqual(out.recommendation.game.performance, 'high');
  assert.strictEqual(out.need.players, 8);
});

test('end to end: inclusive count beats form default', () => {
  const out = runNetwork({ text: 'me and 5 friends, chill, 30 minutes',
    players: 6, minutes: 45, vibe: 'icebreaker', energy: 'medium', constraints: [] }, [], []);
  assert.strictEqual(out.need.players, 6);
  assert.strictEqual(out.need.sources.players, 'text');
});
