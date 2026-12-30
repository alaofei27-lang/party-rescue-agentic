'use strict';
/* Regression tests 2026-12-30: quiet/noise asks ("quiet please", "not too
   loud", "thin walls", 别太吵) parsed as icebreaker/medium so loud games
   stayed eligible; cooperative vs competitive style fell through to
   icebreaker; "me and 7 others" was null and "7 others and me" /
   我和另外7个人 dropped the speaker. GPT + Doubao critique (Hunyuan empty):
   quiet is a noise ceiling, not a genre — deductive/chaos/strategy vibe
   keywords still win, explicit high-energy beats the quiet inference,
   "quietly confident" / "too quiet" / 别太安静 / 邻居不在家 never trigger,
   exclusion ("excluding me") never adds the speaker, and "a couple of
   drinks" never counts as people. */
const test = require('node:test');
const assert = require('node:assert');
const { parseNeed } = require('../runtime.js');

test('quiet and noise-ceiling asks lower energy and suggest chill', () => {
  for (const s of ['8 people, quiet please', '8 people, not too loud',
    '8 people, no shouting', '8 people, thin walls',
    '8 people, baby sleeping next door', '8个人，别太吵',
    '8个人，不要吵到邻居', '8个人，安静一点']) {
    const r = parseNeed(s);
    assert.strictEqual(r.energy, 'low', s);
    assert.strictEqual(r.vibe, 'chill', s);
  }
});

test('quiet does not override genre vibe or explicit high energy', () => {
  assert.strictEqual(parseNeed('8 people, quiet mystery').vibe, 'deductive');
  assert.strictEqual(parseNeed('8 people, quiet mystery').energy, 'low');
  assert.strictEqual(parseNeed('8 people, chaotic but no shouting').vibe, 'chaos');
  assert.strictEqual(parseNeed('8 people, not too loud, but high-energy').energy, 'high');
});

test('quiet traps stay out', () => {
  assert.strictEqual(parseNeed('8 people, quietly confident').energy, 'medium');
  assert.strictEqual(parseNeed('8 people, too quiet, want loud').energy, 'high');
  assert.strictEqual(parseNeed('8 people, not quiet at all, we are loud').energy, 'high');
  assert.strictEqual(parseNeed("8 people, thin walls don't matter").energy, 'medium');
  assert.strictEqual(parseNeed('8个人，邻居不在家，可以吵').energy, 'medium');
  assert.strictEqual(parseNeed('8个人，别太安静，要热闹').vibe, 'chaos');
});

test('cooperative style suggests chill, competitive suggests strategy', () => {
  assert.strictEqual(parseNeed('8 people, cooperative').vibe, 'chill');
  assert.strictEqual(parseNeed('8 people, no competition').vibe, 'chill');
  assert.strictEqual(parseNeed('8 people, non-competitive').vibe, 'chill');
  assert.strictEqual(parseNeed('8个人，合作的，不要对抗').vibe, 'chill');
  assert.strictEqual(parseNeed('8 people, co-op deduction').vibe, 'deductive');
  assert.strictEqual(parseNeed('8 people, not cooperative, everyone solo').vibe, 'icebreaker');
  assert.strictEqual(parseNeed('8 people, competitive').vibe, 'strategy');
  assert.strictEqual(parseNeed('8 people, head to head').vibe, 'strategy');
  assert.strictEqual(parseNeed('8个人，对抗性强一点').vibe, 'strategy');
  assert.strictEqual(parseNeed('8 people, competitive chaos').vibe, 'chaos');
  assert.strictEqual(parseNeed('8 people, competitive salary discussion').vibe, 'icebreaker');
});

test('inclusive others add the speaker, exclusion does not', () => {
  assert.strictEqual(parseNeed('me and 7 others').players, 8);
  assert.strictEqual(parseNeed('me plus seven').players, 8);
  assert.strictEqual(parseNeed('me and seven others').players, 8);
  assert.strictEqual(parseNeed('7 others and me').players, 8);
  assert.strictEqual(parseNeed('我和另外7个人').players, 8);
  assert.strictEqual(parseNeed('我加另外七个人').players, 8);
  assert.strictEqual(parseNeed('另外7个人和我').players, 8);
  assert.strictEqual(parseNeed('7 other people, excluding me').players, 7);
  assert.strictEqual(parseNeed('me and 7 other games, 8 people').players, 8);
});

test('a couple of people is two, anchored to people nouns', () => {
  assert.strictEqual(parseNeed('a couple of people').players, 2);
  assert.strictEqual(parseNeed('just a couple of us').players, 2);
  assert.strictEqual(parseNeed('a couple of people plus me').players, 3);
  assert.strictEqual(parseNeed('a couple of drinks for 8 people').players, 8);
});
