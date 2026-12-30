'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { GAMES, recommend, runNetwork } = require('../runtime.js');

// Regression (2026-12-29): hard-constraint-excluded games scored -999 but
// still won once every compliant game was rerolled away — a drinking game
// was offered to a no-drinking group. Hard constraints are a wall: the
// pick must be null + exhausted, excluded games only as flagged
// alternatives with reasons, never selectable.
const violates = (g, constraints) =>
  (constraints.includes('no-drinking') && g.drinking) ||
  (constraints.includes('shy-friendly') && g.performance === 'high');

for (const constraints of [['no-drinking'], ['shy-friendly'], ['no-drinking', 'shy-friendly']]) {
  test('rerolling every compliant game exhausts, never bends ' + constraints.join('+'), () => {
    const need = { players: 6, minutes: 45, vibe: 'chaos', energy: 'high', constraints };
    const compliant = GAMES.filter(g => !violates(g, constraints)).map(g => g.name);
    const rec = recommend(need, [], compliant);
    assert.strictEqual(rec.game, null);
    assert.strictEqual(rec.exhausted, true);
    assert.ok(rec.alternatives.length > 0, 'excluded games shown with reasons');
    for (const a of rec.alternatives) {
      assert.strictEqual(a.excluded, true, a.name + ' flagged not selectable');
      assert.match(a.reason, /excluded by your/, a.name);
    }
  });

  test('reroll-until-exhausted walk never picks a violator (' + constraints.join('+') + ')', () => {
    const need = { players: 8, minutes: 60, vibe: 'mystery', energy: 'medium', constraints };
    const rerolled = [];
    for (let step = 0; step <= GAMES.length; step++) {
      const rec = recommend(need, [], rerolled);
      if (!rec.game) { assert.strictEqual(rec.exhausted, true); return; }
      assert.strictEqual(violates(rec.game, constraints), false,
        rec.game.name + ' violates ' + constraints.join('+'));
      assert.strictEqual(rec.excluded, false);
      rerolled.push(rec.game.name);
    }
    assert.fail('walk did not terminate in exhaustion');
  });
}

test('runNetwork exhausted script says the constraint was not bent', () => {
  const compliant = GAMES.filter(g => !g.drinking).map(g => g.name);
  const r = runNetwork(
    { players: 6, minutes: 45, vibe: 'chaos', energy: 'high', text: '', constraints: ['no-drinking'] },
    [], compliant);
  assert.strictEqual(r.recommendation.game, null);
  assert.strictEqual(r.recommendation.exhausted, true);
  assert.match(r.script[0], /not bent/);
  assert.match(r.script[0], /no-drinking/);
  assert.deepStrictEqual(r.plan.segments, []);
});

test('no constraints: rerolling everything still exhausts cleanly', () => {
  const rec = recommend(
    { players: 6, minutes: 45, vibe: 'chaos', energy: 'high', constraints: [] },
    [], GAMES.map(g => g.name));
  assert.strictEqual(rec.game, null);
  assert.strictEqual(rec.exhausted, true);
  assert.deepStrictEqual(rec.alternatives, []);
});
