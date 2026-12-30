'use strict';
/* Hard-constraint phrasing, round 2 (bug 2026-12-29): "no booze" and friends
   missed the no-drinking wall and a drinking game was recommended with a
   "drinks are optional" script. Doubao + Qwen critique: dry run/humor/wine
   and permission statements must not arm the wall; identity alone is never
   inferred into a constraint. Explicit low/high energy also parses now. */
const test = require('node:test');
const assert = require('node:assert');
const { parseNeed, runNetwork } = require('../runtime.js');

const cons = s => parseNeed(s).constraints;

test('negated-drinking phrasings arm the no-drinking wall', () => {
  for (const s of [
    'we are not drinking tonight', "we won't be drinking", "two guests can't drink",
    'we cannot drink', 'never drink', 'no longer drinking', 'no booze please',
    'without alcohol', 'avoiding alcohol', 'alcohol is not allowed',
    'drinking is banned', 'a dry event', 'dry party', 'keep it dry',
    'no drinking games', '禁酒', '别喝酒',
  ]) assert.ok(cons(s).includes('no-drinking'), s);
});

test('permission and non-ban dry phrases do not arm the wall', () => {
  for (const s of [
    'no alcohol restrictions', 'drinking is fine', 'alcohol is welcome',
    'drinks are allowed', 'this is not a dry event', "it isn't dry",
    'a dry run before guests arrive', 'dry humor welcome', 'dry red wine',
    'a dry martini for the host', 'we can drink', 'not sober tonight',
  ]) assert.ok(!cons(s).includes('no-drinking'), s);
});

test('identity alone is not inferred into a constraint', () => {
  for (const s of ['one guest is pregnant', 'I am the designated driver', 'kids are coming']) {
    assert.ok(!cons(s).includes('no-drinking'), s);
  }
});

test('end to end: no-booze chaos night never gets the drinking game', () => {
  const r = runNetwork({ players: 6, minutes: 45, vibe: 'icebreaker', energy: 'medium',
    text: '8 people, wild chaos, 90 minutes, hype, no booze', constraints: [] }, [], []);
  assert.ok(r.need.constraints.includes('no-drinking'));
  assert.notStrictEqual(r.recommendation.game.name, 'Hextech Table Monopoly');
  assert.ok(!r.recommendation.game.drinking);
  assert.match(r.script.join(' '), /alcohol-free table/);
});

test('explicit low/high energy parses, negated energy does not win', () => {
  assert.strictEqual(parseNeed('6 people, low energy, 30 minutes').energy, 'low');
  assert.strictEqual(parseNeed('6 people, high-energy, 30 minutes').energy, 'high');
  assert.strictEqual(parseNeed('not low energy, we are pumped').energy, 'high');
  assert.strictEqual(parseNeed('low-key night, 6 people').energy, 'low');
  const r = runNetwork({ players: 6, minutes: 45, vibe: 'icebreaker', energy: 'medium',
    text: '6 people, low energy, 30 minutes', constraints: [] }, [], []);
  assert.strictEqual(r.need.energy, 'low');
  assert.strictEqual(r.need.sources.energy, 'text');
});
