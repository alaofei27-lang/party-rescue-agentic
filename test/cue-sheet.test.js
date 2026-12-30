'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const { runNetwork, cueSheet, trimPlan, planText, GAMES } = require('../runtime.js');

const need = { players: 6, vibe: 'icebreaker', minutes: 90, energy: 'low',
  text: '6 coworkers, two shy, no drinking, 90 minutes',
  constraints: ['no-drinking', 'shy-friendly'] };

test('cue sheet offsets are cumulative and sum to the plan total', () => {
  const r = runNetwork(need, [], []);
  assert.ok(r.cueSheet.rows.length >= 1);
  let at = 0;
  for (const row of r.cueSheet.rows) {
    assert.strictEqual(row.start, at);
    assert.strictEqual(row.end, row.start + row.minutes);
    at = row.end;
  }
  assert.strictEqual(r.cueSheet.total, r.plan.total);
  assert.strictEqual(at, r.plan.total);
});

test('trim cuts closer first, protects warm-up floor, keeps same games', () => {
  const r = runNetwork(need, [], []);
  const t = trimPlan(r.plan, 30, r.need.constraints);
  assert.ok(t.feasible);
  assert.ok(t.total <= t.budget, 'trimmed total fits budget');
  const warm = t.segments.find(s => s.role === 'warm-up');
  if (warm) assert.ok(warm.minutes >= 5, 'shy on-ramp floor kept');
  const before = new Set(r.plan.segments.map(s => s.name));
  for (const s of t.segments) assert.ok(before.has(s.name), 'no game swapped in');
  if (t.cuts.length) assert.strictEqual(t.cuts[0].role, 'closer');
});

test('trim never violates hard constraints (verified vs catalogue)', () => {
  const r = runNetwork(need, [], []);
  for (const late of [0, 10, 30, 120]) {
    const t = trimPlan(r.plan, late, r.need.constraints);
    assert.strictEqual(t.constraintsHonored, true);
    for (const s of t.segments) {
      const g = GAMES.find(x => x.name === s.name);
      assert.ok(!g.drinking, s.name + ' is not a drinking game');
      assert.notStrictEqual(g.performance, 'high', s.name + ' is not high-spotlight');
    }
  }
});

test('impossible overrun is reported, not faked', () => {
  const r = runNetwork(need, [], []);
  const t = trimPlan(r.plan, 10000, r.need.constraints);
  assert.strictEqual(t.feasible, false);
  assert.ok(t.overBy > 0);
  assert.match(t.note, /no constraint was bent/);
});

test('cue sheet follows reroll (no stale cues) and plan text carries it', () => {
  const first = runNetwork(need, [], []);
  const rerolled = runNetwork(need, [], [first.recommendation.game.name]);
  assert.notStrictEqual(rerolled.recommendation.game.name, first.recommendation.game.name);
  const main = rerolled.cueSheet.rows.find(c => c.role === 'main');
  assert.strictEqual(main.name, rerolled.recommendation.game.name);
  assert.deepStrictEqual(cueSheet(rerolled.plan), rerolled.cueSheet);
  assert.match(planText(rerolled), /Cue sheet: \+0–/);
  assert.match(planText(rerolled), /Running 10 min late\?/);
});
