'use strict';
/* Regression tests 2026-12-29: big numbers were truncated to their last
   digits ("100 people" -> players 0 -> clamped to 2; "1000 minutes" -> 5),
   word numerals ("eight people, thirty minutes") silently fell back to
   form defaults, and "nobody drinks" / "don't want alcohol" / "alcohol
   not welcome" missed the no-drinking wall. GPT + Gemini critique:
   anchored nouns only, near-miss/permission phrasings never trigger. */
const test = require('node:test');
const assert = require('node:assert');
const { parseNeed, runNetwork } = require('../runtime.js');

test('big digit counts are captured whole and clamp with the true original', () => {
  assert.strictEqual(parseNeed('100 people, chaos, 90 minutes').players, 100);
  assert.strictEqual(parseNeed('1000 minutes, 8 people').minutes, 1000);
  assert.strictEqual(parseNeed('1,000 minutes, 8 people').minutes, 1000);
  const out = runNetwork({ text: '100 people, chaos, 90 minutes', players: 6,
    minutes: 45, vibe: 'chaos', energy: 'high', constraints: [] }, [], []);
  assert.strictEqual(out.need.players, 30);
  assert.ok(out.need.warnings.some(w => w.field === 'players' && w.original === 100 && w.final === 30));
});

test('English word numerals parse when anchored to people/time nouns', () => {
  const n = parseNeed('eight people, mystery, thirty minutes');
  assert.strictEqual(n.players, 8);
  assert.strictEqual(n.minutes, 30);
  assert.strictEqual(n.explicit.players, true);
  assert.strictEqual(parseNeed('twenty-five people, forty-five minutes').players, 25);
  assert.strictEqual(parseNeed('twenty-five people, forty-five minutes').minutes, 45);
  assert.strictEqual(parseNeed('one hundred people, chill').players, 100);
  assert.strictEqual(parseNeed('a dozen people, chill').players, 12);
  assert.strictEqual(parseNeed('half a dozen of us, two hours').players, 6);
  assert.strictEqual(parseNeed('half a dozen of us, two hours').minutes, 120);
});

test('Chinese numerals parse for players and duration', () => {
  assert.strictEqual(parseNeed('十个人，三十分钟，放松').players, 10);
  assert.strictEqual(parseNeed('十个人，三十分钟，放松').minutes, 30);
  assert.strictEqual(parseNeed('十二个人，两小时').players, 12);
  assert.strictEqual(parseNeed('十二个人，两小时').minutes, 120);
  assert.strictEqual(parseNeed('二十五人玩四十五分钟').players, 25);
  assert.strictEqual(parseNeed('二十五人玩四十五分钟').minutes, 45);
});

test('unanchored or negated word numerals never become counts', () => {
  assert.strictEqual(parseNeed('a dozen reasons, chill').players, null);
  assert.strictEqual(parseNeed('one more game, 8 people').players, 8);
  assert.strictEqual(parseNeed('a couple of drinks, 8 people').players, 8);
  assert.strictEqual(parseNeed('not a dozen people, chill').players, null);
  // A headcount plus a real constraint keeps both.
  const n = parseNeed("eight people don't drink, chaos");
  assert.strictEqual(n.players, 8);
  assert.ok(n.constraints.includes('no-drinking'));
});

test('nobody-drinks phrasings arm the wall; near-misses do not', () => {
  for (const s of ['nobody drinks, 8 people', 'no one drinks alcohol here, 8 people',
    "we don't want alcohol, 8 people", 'alcohol not welcome, 8 people',
    '没人喝酒，8人', '不要酒精，8人', 'no-drinking required, 8 people']) {
    assert.ok(parseNeed(s).constraints.includes('no-drinking'), s);
  }
  for (const s of ['nobody drinks much, 8 people', 'no one drinks except Alex, 8 people',
    "we don't want to ban alcohol, 8 people", 'alcohol is not unwelcome, 8 people',
    'no drinking required, 8 people', "alcohol isn't required, 8 people",
    "we don't need alcohol, 8 people"]) {
    assert.ok(!parseNeed(s).constraints.includes('no-drinking'), s);
  }
  // End to end: the reproduced sentence must never yield a drinking game.
  const out = runNetwork({ text: 'nobody drinks, 8 people, wild chaos, 90 minutes, high energy',
    players: 6, minutes: 45, vibe: 'icebreaker', energy: 'medium', constraints: [] }, [], []);
  assert.ok(out.need.constraints.includes('no-drinking'));
  assert.strictEqual(out.recommendation.game.drinking, false);
});
