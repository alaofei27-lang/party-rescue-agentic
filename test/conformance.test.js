'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'agent-manifest.json'), 'utf8'));
const network = JSON.parse(fs.readFileSync(path.join(root, 'party_rescue.network.json'), 'utf8'));
const links = JSON.parse(fs.readFileSync(path.join(root, 'links.json'), 'utf8'));
const { validateNetwork, parseNeed, recommend, runNetwork } = require('../runtime.js');

test('manifest + network pass local conformance checks', () => {
  assert.deepStrictEqual(validateNetwork(network, manifest), []);
  assert.strictEqual(manifest.networks[0].front_man, 'party_host');
  assert.strictEqual(links.version, 1);
  assert.deepStrictEqual(manifest.allowed_peers, [
    'https://pythonzjw.github.io',
    'https://lingo-bridge-271272218381.us-central1.run.app',
  ]);
  assert.strictEqual(manifest.peer_policy.mode, 'deny-by-default');
});

test('published files contain no secrets or local paths', () => {
  for (const f of ['agent-manifest.json', 'party_rescue.network.json', 'links.json', 'index.html']) {
    const s = fs.readFileSync(path.join(root, f), 'utf8');
    assert.ok(!/sk-[A-Za-z0-9]{16,}/.test(s), f);
    assert.ok(!s.includes('/home/'), f);
  }
});

test('parseNeed extracts group facts without guessing', () => {
  const n = parseNeed('8 coworkers, a bit tired, no drinking, 30 minutes, mystery please');
  assert.strictEqual(n.players, 8);
  assert.strictEqual(n.minutes, 30);
  assert.strictEqual(n.vibe, 'deductive');
  assert.strictEqual(n.energy, 'low');
  assert.deepStrictEqual(n.constraints, ['no-drinking']);
});

test('recommendation respects players/vibe and memory', () => {
  const r = recommend({ players: 6, vibe: 'deductive', minutes: 45, energy: 'medium' }, []);
  assert.strictEqual(r.game.name, 'Fog Harbor Night Market');
  const r2 = recommend({ players: 2, vibe: 'chill', minutes: 30, energy: 'low' },
    [{ game: 'Cozy Story Chain', verdict: 'loved' }]);
  assert.strictEqual(r2.game.name, 'Cozy Story Chain');
});

test('runNetwork emits delegation messages and a script, no key needed', () => {
  const r = runNetwork({ players: 6, vibe: 'icebreaker', minutes: 20, energy: 'medium', text: '' }, []);
  assert.ok(r.messages.length >= 8);
  assert.strictEqual(r.messages[0].to, 'party_host');
  assert.ok(r.script.some(s => s.includes('soft-drink downgrade')));
  assert.ok(r.recommendation.game.name);
});

test('index uses relative asset paths (GitHub Pages subpath safe)', () => {
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  assert.ok(!/(?:src|href)="\//.test(html), 'absolute asset path breaks project Pages subpath');
  for (const f of ['agent-manifest.json', 'party_rescue.network.json', 'links.json', 'runtime.js']) {
    assert.ok(html.includes(f), f + ' not referenced');
  }
});

test('recommendation carries decision evidence (why + honest misfit)', () => {
  const r = runNetwork({ players: 6, vibe: 'deductive', minutes: 45, energy: 'medium', text: '' }, []);
  assert.ok(Array.isArray(r.recommendation.why) && r.recommendation.why.length >= 1);
  assert.ok(typeof r.recommendation.game.misfit === 'string' && r.recommendation.game.misfit.length > 0);
});

test('hard constraints are never violated and rejections say why', () => {
  // Chaos + high energy + 90 min would otherwise pick the drinking game.
  const r = runNetwork({ players: 6, vibe: 'chaos', minutes: 90, energy: 'high',
    text: '6 friends, two shy, no drinking, 90 minutes' }, []);
  assert.notStrictEqual(r.recommendation.game.name, 'Hextech Table Monopoly');
  assert.strictEqual(r.recommendation.game.drinking, false);
  assert.ok(r.need.constraints.includes('no-drinking'));
  assert.ok(r.need.constraints.includes('shy-friendly'));
  assert.ok(Array.isArray(r.recommendation.alternatives) && r.recommendation.alternatives.length === 3);
  for (const a of r.recommendation.alternatives) assert.ok(a.reason.length > 0, a.name);
  const hex = recommend({ players: 6, vibe: 'chaos', minutes: 90, energy: 'high',
    constraints: ['no-drinking'] }, []);
  assert.notStrictEqual(hex.game.name, 'Hextech Table Monopoly');
});

test('meh memory demotes a game', () => {
  const need = { players: 6, vibe: 'deductive', minutes: 45, energy: 'medium', constraints: [] };
  const before = recommend(need, []);
  const after = recommend(need, [{ game: before.game.name, verdict: 'meh' }]);
  assert.ok(after.score < before.score || after.game.name !== before.game.name);
});

test('explicit free text beats form defaults (audit 2026-12-29 #1)', () => {
  const r = runNetwork({ players: 6, vibe: 'icebreaker', minutes: 45, energy: 'medium',
    text: '8 coworkers, mystery, no drinking, 30 minutes' }, []);
  assert.strictEqual(r.need.players, 8);
  assert.strictEqual(r.need.minutes, 30);
  assert.strictEqual(r.need.vibe, 'deductive');
  assert.strictEqual(r.need.sources.players, 'text');
  const bare = runNetwork({ text: '4 friends, chill, 20 minutes' }, []);
  assert.strictEqual(bare.need.players, 4);
  assert.strictEqual(bare.need.vibe, 'chill');
});

test('no-drinking script is alcohol-free, not optional-drinks (audit #2)', () => {
  const r = runNetwork({ players: 6, vibe: 'icebreaker', minutes: 30, energy: 'low',
    text: '6 coworkers, two shy, no drinking, 30 minutes' }, []);
  assert.ok(r.script.some(s => s.includes('alcohol-free')));
  assert.ok(!r.script.some(s => s.includes('drinks are optional')));
});

test('index escapes all dynamic HTML incl BYOK errors (audit #3)', () => {
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  assert.ok(html.includes("replace(/&/g,'&amp;')"));
  assert.ok(html.includes('esc(e.message)'));
  assert.strictEqual(html.split("replace(/</g,'&lt;')").length - 1, 1, 'only inside esc()');
});

test('validation clamps/falls back with original->final warnings, never silently', () => {
  const r = runNetwork({ players: 99, minutes: 999, vibe: 'bogus', energy: 'wild',
    constraints: ['no-drinking', 'teleport'], text: '' }, []);
  assert.strictEqual(r.need.players, 30);
  assert.strictEqual(r.need.minutes, 240);
  assert.strictEqual(r.need.vibe, 'icebreaker');
  assert.strictEqual(r.need.energy, 'medium');
  // Hard constraint survives validation; only the unknown label drops.
  assert.deepStrictEqual(r.need.constraints, ['no-drinking']);
  assert.strictEqual(r.recommendation.game.drinking, false);
  for (const f of ['players', 'minutes', 'vibe', 'energy', 'constraints']) {
    const w = r.need.warnings.find(x => x.field === f);
    assert.ok(w && 'original' in w && 'final' in w && w.reason, f);
  }
});

test('text-vs-form conflicts are listed and text wins', () => {
  const r = runNetwork({ players: 6, minutes: 45, vibe: 'icebreaker', energy: 'medium',
    text: '8 coworkers, mystery, 30 minutes' }, []);
  assert.strictEqual(r.need.players, 8);
  const fields = r.need.conflicts.map(c => c.field).sort();
  assert.deepStrictEqual(fields, ['minutes', 'players', 'vibe']);
  assert.ok(r.need.conflicts.every(c => c.winner === 'text'));
});

test('negated/ambiguous mentions do not invent hard constraints', () => {
  assert.deepStrictEqual(parseNeed('8 loud friends, not shy at all, drinking is fine').constraints, []);
  assert.deepStrictEqual(parseNeed('我喝一点没关系，大家不社恐').constraints, []);
  assert.deepStrictEqual(parseNeed('6 friends, two shy, no drinking').constraints,
    ['no-drinking', 'shy-friendly']);
});

test('reroll excludes the pick, keeps hard constraints, exhausts gracefully', () => {
  const { GAMES } = require('../runtime.js');
  const need = { players: 6, vibe: 'chaos', minutes: 90, energy: 'high',
    text: '6 friends, two shy, no drinking, 90 minutes' };
  const first = runNetwork(need, []);
  const second = runNetwork(need, [], [first.recommendation.game.name]);
  assert.notStrictEqual(second.recommendation.game.name, first.recommendation.game.name);
  // Gemini's must-have: hard constraint holds on the first reroll, no extra call.
  assert.strictEqual(second.recommendation.game.drinking, false);
  assert.ok(!second.recommendation.alternatives.some(a => a.name === first.recommendation.game.name));
  const out = runNetwork(need, [], GAMES.map(g => g.name));
  assert.strictEqual(out.recommendation.game, null);
  assert.strictEqual(out.recommendation.exhausted, true);
  assert.ok(out.script[0].includes('rerolled'));
});

test('verdicts are context-keyed: latest wins only within same context (GPT)', () => {
  const { contextKey, upsertVerdict } = require('../runtime.js');
  const chill = contextKey({ players: 4, vibe: 'chill', constraints: [] });
  const loud = contextKey({ players: 10, vibe: 'chaos', constraints: ['no-drinking'] });
  assert.notStrictEqual(chill, loud);
  let m = upsertVerdict([], { game: 'Cozy Story Chain', verdict: 'loved', context: chill });
  m = upsertVerdict(m, { game: 'Cozy Story Chain', verdict: 'meh', context: loud });
  assert.strictEqual(m.length, 2, 'different contexts keep both verdicts');
  m = upsertVerdict(m, { game: 'Cozy Story Chain', verdict: 'meh', context: chill });
  assert.strictEqual(m.length, 2, 'same context replaces, not appends');
  assert.strictEqual(m.find(x => x.context === chill).verdict, 'meh');
  assert.strictEqual(m.find(x => x.context === loud).verdict, 'meh');
  // Same-context meh demotes harder than other-context meh.
  const need = { players: 2, vibe: 'chill', minutes: 30, energy: 'low', constraints: [] }; // same 'small' context bucket
  const same = recommend(need, [{ game: 'Cozy Story Chain', verdict: 'meh', context: chill }]);
  const other = recommend(need, [{ game: 'Cozy Story Chain', verdict: 'meh', context: loud }]);
  const cozy = r => (r.game.name === 'Cozy Story Chain' ? r.score
    : r.alternatives.find(a => a.name === 'Cozy Story Chain').score);
  assert.ok(cozy(same) < cozy(other), 'same-context verdict weighs more');
});

test('evening plan: budget + hard constraints on every segment, reroll re-plans (DeepSeek)', () => {
  const { GAMES } = require('../runtime.js');
  const byName = Object.fromEntries(GAMES.map(g => [g.name, g]));
  const need = { players: 6, vibe: 'chaos', minutes: 90, energy: 'high',
    text: '6 friends, two shy, no drinking, 90 minutes' };
  for (const exclude of [[], null]) {
    const r = runNetwork(need, [], exclude || []);
    assert.strictEqual(r.plan.degraded, false);
    assert.deepStrictEqual(r.plan.segments.map(s => s.role), ['warm-up', 'main', 'closer']);
    assert.ok(r.plan.total <= r.plan.budget, 'total within budget');
    assert.strictEqual(r.plan.total, r.plan.segments.reduce((a, s) => a + s.minutes, 0));
    for (const s of r.plan.segments) {
      assert.ok(s.minutes >= 5, s.role + ' playable length');
      assert.strictEqual(byName[s.name].drinking, false, s.role + ' honors no-drinking');
      assert.notStrictEqual(byName[s.name].performance, 'high', s.role + ' honors shy-friendly');
      assert.ok(s.transition.includes(s.name), 'transition names the actual game');
      assert.ok(!/\{[^}]+\}|TODO|placeholder/i.test(s.transition), 'no unfilled placeholder');
    }
    assert.strictEqual(new Set(r.plan.segments.map(s => s.name)).size, 3, 'three distinct games');
    if (exclude === null) {
      // Reroll the main pick: the whole evening must re-plan around the new main.
      const first = runNetwork(need, [], []);
      const second = runNetwork(need, [], [first.recommendation.game.name]);
      assert.strictEqual(second.plan.segments[1].name, second.recommendation.game.name);
      assert.ok(!second.plan.segments.some(s => s.name === first.recommendation.game.name),
        'rerolled game appears in no segment');
      assert.ok(second.plan.total <= second.plan.budget);
    }
  }
});

test('evening plan: tight budget degrades explicitly, never squeezes three acts', () => {
  const r = runNetwork({ players: 4, vibe: 'chill', minutes: 20, energy: 'low', text: '' }, []);
  assert.strictEqual(r.plan.degraded, true);
  assert.strictEqual(r.plan.segments.length, 1);
  assert.ok(r.plan.note.includes('too tight'));
});

test('catalogue integrity: 18 distinct games, every vibe covered, how-to-play present', () => {
  const { GAMES, VIBES } = require('../runtime.js');
  assert.strictEqual(GAMES.length, 18);
  assert.strictEqual(new Set(GAMES.map(g => g.name)).size, 18, 'names unique');
  assert.strictEqual(new Set(GAMES.map(g => g.how)).size, 18, 'no reskinned how-to-play');
  for (const v of VIBES) {
    assert.ok(GAMES.filter(g => g.vibes.includes(v)).length >= 3, v + ' needs >=3 games');
  }
  for (const g of GAMES) {
    assert.ok(g.players[0] >= 2 && g.players[1] <= 30 && g.players[0] < g.players[1], g.name);
    assert.ok(g.minutes >= 10 && g.minutes <= 90, g.name);
    assert.ok(g.fit.length > 10 && g.misfit.length > 10 && g.how.length > 30, g.name);
    assert.ok(['low', 'medium', 'high'].includes(g.performance), g.name);
  }
  // Player-count coverage: small, mid and large groups each have real options.
  for (const n of [2, 4, 8, 12, 20]) {
    assert.ok(GAMES.some(g => n >= g.players[0] && n <= g.players[1]), n + ' players covered');
  }
});

test('exhaustive hard-constraint penetration: zero violations, pick always in catalogue (Gemini+Doubao)', () => {
  const { GAMES, VIBES, ENERGIES } = require('../runtime.js');
  const names = new Set(GAMES.map(g => g.name));
  const constraintSets = [[], ['no-drinking'], ['shy-friendly'], ['no-drinking', 'shy-friendly']];
  let checked = 0;
  for (const players of [2, 3, 6, 10, 16, 24, 30])
  for (const vibe of VIBES)
  for (const energy of ENERGIES)
  for (const minutes of [15, 45, 90])
  for (const constraints of constraintSets) {
    const r = recommend({ players, vibe, energy, minutes, constraints }, []);
    assert.ok(r.game && names.has(r.game.name), 'pick must exist in catalogue');
    if (constraints.includes('no-drinking')) assert.strictEqual(r.game.drinking, false);
    if (constraints.includes('shy-friendly')) assert.notStrictEqual(r.game.performance, 'high');
    checked++;
  }
  assert.strictEqual(checked, 7 * 5 * 3 * 3 * 4);
});

test('share link: round-trip restores need+rerolls, constraints re-checked (GPT+DeepSeek)', () => {
  const { encodeShareState, decodeShareState, planText } = require('../runtime.js');
  const need = { players: 6, minutes: 30, vibe: 'icebreaker', energy: 'low',
    constraints: ['no-drinking', 'shy-friendly'] };
  const enc = encodeShareState(need, ['Two Truths & a Bluff', 'Not A Real Game']);
  assert.ok(/^[A-Za-z0-9_-]+$/.test(enc), 'hash-safe alphabet');
  const dec = decodeShareState(enc);
  assert.deepStrictEqual(dec.need, { ...need, text: '' });
  assert.deepStrictEqual(dec.rerolled, ['Two Truths & a Bluff'], 'unknown game dropped at encode');
  const r = runNetwork(dec.need, [], dec.rerolled);
  assert.strictEqual(r.recommendation.game.drinking, false);
  assert.notStrictEqual(r.recommendation.game.performance, 'high');
  assert.notStrictEqual(r.recommendation.game.name, 'Two Truths & a Bluff');
  const txt = planText(r);
  assert.ok(txt.includes(r.recommendation.game.name) && txt.includes('Hard constraints honored'));
});

test('share link: allowlist only — no text, memory, or key material ever encodes', () => {
  const { encodeShareState, decodeShareState } = require('../runtime.js');
  const enc = encodeShareState({ players: 6, minutes: 30, vibe: 'chill', energy: 'low',
    constraints: [], text: 'secret description', key: 'sk-should-never-travel',
    memory: [{ game: 'Cozy Story Chain', verdict: 'loved' }] }, []);
  const raw = Buffer.from(enc.replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8');
  assert.ok(!raw.includes('secret') && !raw.includes('sk-') && !raw.includes('loved'), raw);
  assert.deepStrictEqual(Object.keys(JSON.parse(raw)).sort(), ['c', 'e', 'm', 'p', 'v', 'vibe', 'x']);
  assert.ok(decodeShareState(enc));
});

test('share link: malformed/foreign payloads return null, unknown games warn', () => {
  const { decodeShareState } = require('../runtime.js');
  assert.strictEqual(decodeShareState(''), null);
  assert.strictEqual(decodeShareState('!!!not-base64!!!'), null);
  assert.strictEqual(decodeShareState(Buffer.from('{"v":2}').toString('base64url')), null);
  assert.strictEqual(decodeShareState(Buffer.from('not json').toString('base64url')), null);
  const foreign = Buffer.from(JSON.stringify({ v: 1, p: 6, m: 30, vibe: 'chill', e: 'low',
    c: ['no-drinking', 'teleport'], x: ['Ghost Game', 'Cozy Story Chain'] })).toString('base64url');
  const dec = decodeShareState(foreign);
  assert.deepStrictEqual(dec.need.constraints, ['no-drinking'], 'unknown constraint dropped');
  assert.deepStrictEqual(dec.rerolled, ['Cozy Story Chain']);
  assert.ok(dec.warnings.some(w => w.includes('Ghost Game')), 'dropped game is flagged, not silent');
});

test('conformance report: real published files pass every live check (Doubao+Gemini)', () => {
  const { conformanceReport } = require('../runtime.js');
  const rep = conformanceReport(network, manifest, links);
  assert.strictEqual(rep.passed, rep.total, JSON.stringify(rep.checks.filter(c => !c.pass)));
  assert.ok(rep.note.includes('official Stage 1 checker'), 'must not claim to replace official checker');
});

test('conformance report: fault injection fails the exact check, never hardcoded pass', () => {
  const { conformanceReport } = require('../runtime.js');
  const clone = o => JSON.parse(JSON.stringify(o));
  const byId = (rep, id) => rep.checks.find(c => c.id === id).pass;
  let m = clone(manifest); m.networks[0].front_man = 'ghost_agent';
  assert.strictEqual(byId(conformanceReport(network, m), 'front-man'), false);
  m = clone(manifest); m.allowed_peers = ['https://evil.example'];
  assert.strictEqual(byId(conformanceReport(network, m, links), 'peer-policy'), false,
    'unused allowed_peer must fail');
  m = clone(manifest); m.allowed_peers = [];
  assert.strictEqual(byId(conformanceReport(network, m, links), 'peer-policy'), false,
    'tool ref origin missing from allowed_peers must fail');
  const badLinks = clone(links); badLinks.networks.party_rescue.meetup_weave = 'https://evil.example/meetup_weave';
  assert.strictEqual(byId(conformanceReport(network, manifest, badLinks), 'peer-policy'), false,
    'links binding drift must fail');
  let n = clone(network); n.tools[0].tools.push('nonexistent_agent');
  assert.strictEqual(byId(conformanceReport(n, manifest), 'tool-refs'), false);
  n = clone(network); n.metadata.sly_data.allow = ['home_address'];
  assert.strictEqual(byId(conformanceReport(n, manifest), 'sly-data'), false);
  n = clone(network); n.tools[1].instructions = '';
  assert.strictEqual(byId(conformanceReport(n, manifest), 'agent-descriptions'), false);
  assert.strictEqual(byId(conformanceReport(null, null), 'network-tools'), false);
});

test('trace export: recursive redaction of text, keys, bearer tokens, local paths', () => {
  const { sanitizeTrace, traceExport } = require('../runtime.js');
  const fakeKey = 'sk-' + 'A'.repeat(24);
  const dirty = { text: 'my private party description', api_key: fakeKey,
    nested: [{ Authorization: 'Bearer ' + fakeKey, note: 'see /home/someone/secret.txt and ' + fakeKey }],
    keep: 'Silent Sketch Relay' };
  const clean = JSON.stringify(sanitizeTrace(dirty));
  assert.ok(!clean.includes('private party') && !clean.includes(fakeKey)
    && !clean.includes('/home/') && clean.includes('Silent Sketch Relay'), clean);
  const r = runNetwork({ players: 6, vibe: 'icebreaker', minutes: 30, energy: 'low',
    text: '6 coworkers, two shy, no drinking, 30 minutes', constraints: [] }, [], []);
  const trace = JSON.stringify(traceExport(r));
  assert.ok(!trace.includes('coworkers'), 'description text must not export');
  assert.ok(trace.includes(r.recommendation.game.name), 'trace still proves the delegation result');
});

test('submission docs match shipped catalogue and features (no stale claims)', () => {
  const { GAMES } = require('../runtime.js');
  for (const f of ['SUBMISSION.md', 'README.md']) {
    const s = fs.readFileSync(path.join(root, f), 'utf8');
    assert.ok(s.includes(String(GAMES.length)), f + ' must state real catalogue size ' + GAMES.length);
    assert.ok(!/\(6 games\)|small \(6/.test(s), f + ' still claims 6 games');
  }
  const sub = fs.readFileSync(path.join(root, 'SUBMISSION.md'), 'utf8');
  for (const kw of ['reroll', 'share', 'conformance self-check', 'three-act', 'redacted']) {
    assert.ok(sub.toLowerCase().includes(kw), 'SUBMISSION.md missing shipped feature: ' + kw);
  }
  const vid = fs.readFileSync(path.join(root, 'VIDEO_SCRIPT.md'), 'utf8');
  assert.ok(vid.includes('reroll') && vid.includes('self-check'), 'VIDEO_SCRIPT.md must show reroll + self-check');
});
