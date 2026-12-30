'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const { runNetwork, planEvening, trimPlan, cueSheet, splitTables, GAMES, VIBES } = require('../runtime.js');
const byName = Object.fromEntries(GAMES.map(g => [g.name, g]));

test('every segment shows its real catalogue minutes, never a budget fraction', () => {
  for (const players of [2, 4, 6, 8, 12, 25, 30]) {
    for (const vibe of VIBES) {
      for (const minutes of [20, 30, 45, 60, 90, 120]) {
        const r = runNetwork({ players, minutes, vibe, energy: 'medium',
          constraints: ['no-drinking', 'shy-friendly'], text: '' }, [], []);
        for (const s of r.plan.segments) {
          assert.strictEqual(s.minutes, byName[s.name].minutes,
            s.name + ' shown at catalogue length (' + players + 'p ' + vibe + ' ' + minutes + 'm)');
          assert.ok(splitTables(players, byName[s.name]).feasible,
            s.name + ' seats ' + players + ' (single table or honest split)');
        }
        assert.strictEqual(r.plan.total, r.plan.segments.reduce((a, s) => a + s.minutes, 0));
        assert.strictEqual(cueSheet(r.plan).total, r.plan.total, 'cue sheet agrees with plan');
        if (!r.plan.degraded) assert.ok(r.plan.total <= r.plan.budget, 'three acts fit budget');
      }
    }
  }
});

test('main game over budget is stated exactly, never shrunk', () => {
  const alibi = byName['Alibi Swap']; // 50 catalogue minutes
  const plan = planEvening({ game: alibi, why: [] },
    { players: 8, minutes: 40, vibe: 'deductive', constraints: [] }, []);
  assert.strictEqual(plan.segments[0].minutes, 50);
  assert.match(plan.note, /10 min over your 40 min budget/);
  assert.match(plan.note, /not shrunk/);
});

test('only-main-fits degrades honestly instead of squeezing side acts', () => {
  const r = runNetwork({ players: 8, minutes: 60, vibe: 'deductive', energy: 'medium',
    constraints: [], text: '' }, [], []);
  assert.strictEqual(r.recommendation.game.name, 'Alibi Swap');
  assert.strictEqual(r.plan.degraded, true);
  assert.strictEqual(r.plan.segments.length, 1);
  assert.match(r.plan.note, /no warm-up \+ closer pair fits the remaining 10 min/);
});

test('25-30 player segments carry their table split', () => {
  const r = runNetwork({ players: 30, minutes: 90, vibe: 'icebreaker', energy: 'medium',
    constraints: [], text: '' }, [], []);
  assert.strictEqual(r.plan.segments.length, 3);
  for (const s of r.plan.segments) assert.match(s.tables || '', /Split into \d+ tables/);
});

test('running-late trim drops whole acts, never rescales a game', () => {
  const r = runNetwork({ players: 6, minutes: 90, vibe: 'icebreaker', energy: 'low',
    constraints: ['no-drinking', 'shy-friendly'], text: '' }, [], []);
  for (const late of [10, 30, 60, 10000]) {
    const t = trimPlan(r.plan, late, r.need.constraints);
    for (const s of t.segments) {
      assert.strictEqual(s.minutes, byName[s.name].minutes, s.name + ' keeps catalogue length');
    }
    if (t.cuts.length) assert.strictEqual(t.cuts[0].role, 'closer', 'closer dropped first');
    for (const c of t.cuts) assert.strictEqual(c.dropped, true);
    if (t.feasible) assert.ok(t.total + late <= t.budget + 0 || t.total <= t.budget);
    else assert.ok(t.overBy > 0 && /no constraint was bent/.test(t.note));
  }
});
