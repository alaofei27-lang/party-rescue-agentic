'use strict';
/* Regression tests 2026-12-30: decimal tails were captured as whole values
   ("90.5 minutes" -> 5, "12.5 people" -> 5, overriding the form),
   "half dozen people" (no inner "a") matched bare "dozen" and became 12,
   and the most natural Chinese no-drinking phrasings (不想喝酒 / 谢绝饮酒 /
   酒精过敏 / 不能喝 / 今晚不喝) plus English alcohol allergy missed the
   hard-constraint wall. GPT + Doubao critique: fractional people are
   rejected (fall back to form), fractional minutes round whole, and
   moderation/double-negative near-misses (不想喝太多, 不能喝太多,
   不是不能喝, 想喝酒) never trigger. */
const test = require('node:test');
const assert = require('node:assert');
const { parseNeed, runNetwork } = require('../runtime.js');

test('fractional minutes round whole, never capture the decimal tail', () => {
  assert.strictEqual(parseNeed('6 people, 90.5 minutes, chill').minutes, 91);
  assert.strictEqual(parseNeed('6 people, 45.4 minutes, chill').minutes, 45);
  assert.strictEqual(parseNeed('6 people, 1,000.5 minutes, chill').minutes, 1001);
  assert.strictEqual(parseNeed('6 people, .5 hours, chill').minutes, 30);
});

test('fractional headcount is rejected, not rounded or tail-captured', () => {
  const p = parseNeed('12.5 people, chill, 30 minutes');
  assert.strictEqual(p.players, null);
  assert.strictEqual(p.explicit.players, false);
  assert.strictEqual(parseNeed('12.0 people, chill').players, 12);
  const out = runNetwork({ text: '12.5 people, chill, 30 minutes', players: 6,
    minutes: 45, vibe: 'icebreaker', energy: 'medium', constraints: [] }, [], []);
  assert.strictEqual(out.need.players, 6); // form value survives
  assert.strictEqual(out.need.sources.players, 'form');
});

test('half dozen without the inner "a" is six, not twelve', () => {
  assert.strictEqual(parseNeed('half dozen people, chill').players, 6);
  assert.strictEqual(parseNeed('a half dozen people, chill').players, 6);
  assert.strictEqual(parseNeed('half-dozen people, chill').players, 6);
  assert.strictEqual(parseNeed('half a dozen of us, two hours').players, 6);
  assert.strictEqual(parseNeed('a dozen people, chill').players, 12);
});

test('natural Chinese no-drinking phrasings arm the wall', () => {
  for (const phrase of ['不想喝酒', '不打算喝酒', '不准备喝酒', '谢绝饮酒',
    '酒精过敏', '酒精不耐受', '不能喝', '今晚不喝', '不喝了', '不碰酒',
    '一滴酒都不喝', '不会喝酒']) {
    const p = parseNeed('6人，' + phrase + '，闹一点，90分钟');
    assert.ok(p.constraints.includes('no-drinking'), phrase);
  }
});

test('English allergy phrasings arm the wall', () => {
  for (const phrase of ['alcohol allergy', 'allergic to alcohol',
    "can't have alcohol", 'no alcohol for me', "don't consume alcohol"]) {
    const p = parseNeed('6 people, ' + phrase + ', chaos, 90 minutes');
    assert.ok(p.constraints.includes('no-drinking'), phrase);
  }
});

test('moderation and double-negative near-misses never trigger', () => {
  for (const text of ['6人，想喝酒，闹一点，90分钟',
    '6人，不是不能喝酒，闹一点，90分钟',
    '6人，不想喝太多，闹一点，90分钟',
    '6人，不能喝太多，闹一点，90分钟',
    '6 people, not allergic to alcohol, chaos, 90 minutes',
    "6 people, don't drink much, chaos, 90 minutes"]) {
    assert.ok(!parseNeed(text).constraints.includes('no-drinking'), text);
  }
});

test('end to end: 不想喝酒 never gets a drinking game or drinks-optional script', () => {
  const out = runNetwork({ text: '6人，不想喝酒，闹一点，90分钟', players: 6,
    minutes: 45, vibe: 'icebreaker', energy: 'medium', constraints: [] }, [], []);
  assert.ok(out.need.constraints.includes('no-drinking'));
  assert.strictEqual(out.recommendation.game.drinking, false);
  assert.ok(out.script.some(line => line.includes('alcohol-free table')));
  assert.ok(!out.script.some(line => line.includes('drinks are optional')));
});
