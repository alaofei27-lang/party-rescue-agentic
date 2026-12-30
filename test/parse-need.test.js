'use strict';
/* Regression tests for free-text parsing defects found by probe 2026-12-29:
   a leading duration was read as a player count, hours parsed as null, and
   negated vibe keywords still won. GPT + Qwen critique: negation must scope
   to the keyword it governs, ranges and 半小时 must parse. */
const test = require('node:test');
const assert = require('node:assert');
const { parseNeed, runNetwork } = require('../runtime.js');

test('leading duration is not a player count', () => {
  const n = parseNeed('30 minutes with friends, chill');
  assert.strictEqual(n.players, null);
  assert.strictEqual(n.explicit.players, false);
  assert.strictEqual(n.minutes, 30);
  assert.strictEqual(parseNeed('2 hours, 6 people, chill').players, 6);
  // End to end: the form value must survive a duration-first sentence.
  const out = runNetwork({ text: '30 minutes, chill', players: 6, minutes: 45,
    vibe: 'icebreaker', energy: 'medium', constraints: [] }, [], []);
  assert.strictEqual(out.need.players, 6);
  assert.strictEqual(out.need.sources.players, 'form');
});

test('bare leading number and ranges still parse as players', () => {
  assert.strictEqual(parseNeed('8, mystery, 30 minutes').players, 8);
  assert.strictEqual(parseNeed('8-10 people, chill, 30 minutes').players, 9);
  assert.strictEqual(parseNeed('3–5人玩半小时').players, 4);
  assert.strictEqual(parseNeed('8 of us, chill').players, 8);
});

test('hours parse in numeric and word forms, EN and ZH', () => {
  assert.strictEqual(parseNeed('6 people, 2 hours, chill').minutes, 120);
  assert.strictEqual(parseNeed('6 people, 1.5 hours, chill').minutes, 90);
  assert.strictEqual(parseNeed('6 people, an hour and a half, chill').minutes, 90);
  assert.strictEqual(parseNeed('6 people, half an hour, chill').minutes, 30);
  assert.strictEqual(parseNeed('6人，2小时，放松').minutes, 120);
  assert.strictEqual(parseNeed('6人，一个半小时，放松').minutes, 90);
  assert.strictEqual(parseNeed('6人，半小时，放松').minutes, 30);
  assert.strictEqual(parseNeed('6 people, 1 hour 30 minutes, chill').minutes, 90);
  assert.strictEqual(parseNeed('6人，1小时30分钟，放松').minutes, 90);
});

test('negated vibe/energy keywords do not win; later positives do', () => {
  assert.strictEqual(parseNeed('no mystery please, 6 people, chill, 30 minutes').vibe, 'chill');
  assert.strictEqual(parseNeed('not chill at all, 6 people want chaos, 30 minutes').vibe, 'chaos');
  assert.strictEqual(parseNeed('别来推理，6人放松半小时').vibe, 'chill');
  assert.strictEqual(parseNeed("don't want a mystery, 6 people, cozy, 30 minutes").vibe, 'chill');
  // Negation governs only its own keyword: no-drinking must not kill chaos.
  const n = parseNeed('no-drinking chaos night, 6 people, 90 minutes');
  assert.strictEqual(n.vibe, 'chaos');
  assert.deepStrictEqual(n.constraints, ['no-drinking']);
  assert.strictEqual(parseNeed('not tired, 6 people, hype, 30 minutes').energy, 'high');
});

test('common no-drinking phrasings trigger the hard wall', () => {
  for (const s of ["I don't drink alcohol, wild chaos night", 'I don’t drink, 6 people',
    'we are sober, 6 people', 'alcohol-free party, 6 people', 'non-drinkers here',
    'no alcohol please', 'zero-proof only', '6人滴酒不沾', '他戒酒了，6人', '不能喝酒']) {
    assert.ok(parseNeed(s).constraints.includes('no-drinking'), s);
  }
  // End to end: the exact reproduced sentence must never yield a drinking game.
  const out = runNetwork({ text: "I don't drink alcohol, wild chaos night", players: 6,
    minutes: 120, vibe: 'chaos', energy: 'high', constraints: [] }, [], []);
  assert.ok(out.need.constraints.includes('no-drinking'));
  assert.strictEqual(out.recommendation.game.drinking, false);
  assert.ok(out.script.some(l => l.includes('alcohol-free table')));
});

test('denied constraints and near-miss preferences do not trigger', () => {
  for (const s of ['not sober tonight, give me chaos', 'we are not alcohol-free',
    "I'm not a non-drinker", "alcohol-free isn't required", 'never sober when playing',
    "I don't drink much", '不戒酒，6人', '不是不能喝酒']) {
    assert.ok(!parseNeed(s).constraints.includes('no-drinking'), s);
  }
  assert.ok(!parseNeed('shy-friendly not needed, loud crowd').constraints.includes('shy-friendly'));
  assert.ok(!parseNeed("social anxiety isn't an issue").constraints.includes('shy-friendly'));
  assert.ok(parseNeed('social anxiety, 6 people chill').constraints.includes('shy-friendly'));
  assert.ok(parseNeed('有社交焦虑，6人').constraints.includes('shy-friendly'));
  // Mixed clauses: denying one constraint must not strip the other.
  const mixed = parseNeed('not sober, but two shy friends, 6 people');
  assert.ok(!mixed.constraints.includes('no-drinking'));
  assert.ok(mixed.constraints.includes('shy-friendly'));
});

test('existing demo phrasing unchanged', () => {
  const n = parseNeed('8 coworkers, a bit tired, no drinking, 30 minutes, mystery please');
  assert.strictEqual(n.players, 8);
  assert.strictEqual(n.minutes, 30);
  assert.strictEqual(n.vibe, 'deductive');
  assert.strictEqual(n.energy, 'low');
  assert.deepStrictEqual(n.constraints, ['no-drinking']);
});
