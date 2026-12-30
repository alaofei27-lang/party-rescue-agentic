'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { GAMES, splitTables, recommend, runNetwork, planText } = require('../runtime.js');

const game = (min, max) => ({ name: 'T', players: [min, max] });

test('boundary 24/25/30: single table, first split, max group', () => {
  assert.deepStrictEqual(splitTables(24, game(4, 24)).tables, [24]);
  const s25 = splitTables(25, game(4, 24));
  assert.strictEqual(s25.feasible, true);
  assert.strictEqual(s25.tables.reduce((a, t) => a + t, 0), 25);
  assert.ok(s25.tables.every(t => t >= 4 && t <= 24));
  const s30 = splitTables(30, game(4, 10));
  assert.deepStrictEqual(s30.tables, [10, 10, 10]);
});

test('every catalogue game at 25-30 either splits in-range or reports leftover honestly', () => {
  for (const g of GAMES) for (const p of [25, 27, 30]) {
    const s = splitTables(p, g);
    const seated = s.tables.reduce((a, t) => a + t, 0);
    assert.strictEqual(seated + s.leftover, p, g.name + ' @' + p);
    assert.ok(s.tables.every(t => t >= g.players[0] && t <= g.players[1]), g.name + ' @' + p);
    if (s.feasible) assert.strictEqual(s.leftover, 0);
  }
});

test('impossible split gives closest honest option, never fakes a fit', () => {
  const s = splitTables(30, game(12, 12));
  assert.strictEqual(s.feasible, false);
  assert.deepStrictEqual(s.tables, [12, 12]);
  assert.strictEqual(s.leftover, 6);
  assert.match(s.note, /Cannot seat all 30/);
  const short = splitTables(3, game(5, 12));
  assert.strictEqual(short.feasible, false);
  assert.match(short.note, /2 short/);
});

test('25-30 recommendation is no longer penalized when a split seats everyone', () => {
  const rec = recommend({ players: 28, minutes: 45, vibe: 'icebreaker', energy: 'medium', constraints: ['no-drinking', 'shy-friendly'] }, [], []);
  assert.ok(rec.tables.feasible);
  assert.strictEqual(rec.tables.tables.reduce((a, t) => a + t, 0), 28);
  assert.ok(rec.why.some(w => /split as|fits 28/.test(w)));
  assert.ok(!rec.game.drinking && rec.game.performance !== 'high');
});

test('agent message, planText and result agree on the same split', () => {
  const r = runNetwork({ players: 28, minutes: 45, vibe: 'icebreaker', energy: 'medium', text: '', constraints: [] }, [], []);
  const msg = r.messages.find(m => m.from === 'round_host');
  assert.strictEqual(msg.payload.tables, r.tables.note);
  if (r.tables.needed) assert.ok(planText(r).includes('Tables: ' + r.tables.note));
});
