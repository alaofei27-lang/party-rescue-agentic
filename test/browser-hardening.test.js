'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { parseMemory, validateRouterBase } = require('../runtime.js');
const indexHtml = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');

test('parseMemory degrades corrupted storage to no memory, never throws', () => {
  assert.deepStrictEqual(parseMemory(null), []);
  assert.deepStrictEqual(parseMemory('not json{'), []);
  assert.deepStrictEqual(parseMemory('{"game":"x"}'), []); // non-array
  assert.deepStrictEqual(parseMemory('"loved"'), []);
  assert.deepStrictEqual(parseMemory('42'), []);
});

test('parseMemory keeps only well-formed verdicts and caps at 50', () => {
  const raw = JSON.stringify([
    { game: 'Silent Sketch Relay', verdict: 'loved', context: 'icebreaker|mid|none', at: 1, extra: 'drop me' },
    { game: 'Bad Verdict', verdict: 'adored' },
    { verdict: 'meh' },
    null, 'junk', 7,
    { game: 'Meh Game', verdict: 'meh', context: 42 },
    ...Array.from({ length: 60 }, (_, i) => ({ game: 'G' + i, verdict: 'meh' })),
  ]);
  const m = parseMemory(raw);
  assert.strictEqual(m.length, 50);
  assert.ok(m.every(e => e.game && (e.verdict === 'loved' || e.verdict === 'meh')));
  const one = parseMemory(JSON.stringify([
    { game: 'Silent Sketch Relay', verdict: 'loved', context: 'icebreaker|mid|none', at: 1, extra: 'drop me' }]));
  assert.deepStrictEqual(one, [{ game: 'Silent Sketch Relay', verdict: 'loved', context: 'icebreaker|mid|none', at: 1 }]);
});

test('validateRouterBase refuses plaintext http to remote hosts (key leak)', () => {
  const r = validateRouterBase('http://api.example.com/v1');
  assert.strictEqual(r.ok, false);
  assert.match(r.reason, /plaintext http/);
});

test('validateRouterBase allows https only, normalises trailing slash', () => {
  assert.deepStrictEqual(validateRouterBase('https://api.otari.ai/api/v1/'),
    { ok: true, url: 'https://api.otari.ai/api/v1' });
  assert.strictEqual(validateRouterBase('http://127.0.0.1:8080/v1').ok, false);
});

test('validateRouterBase rejects embedded credentials, query, junk and other schemes', () => {
  assert.strictEqual(validateRouterBase('https://user:pass@api.example.com/v1').ok, false);
  assert.strictEqual(validateRouterBase('https://api.example.com/v1?key=abc').ok, false);
  assert.strictEqual(validateRouterBase('https://api.example.com/v1#frag').ok, false);
  assert.strictEqual(validateRouterBase('ftp://api.example.com').ok, false);
  assert.strictEqual(validateRouterBase('not a url').ok, false);
  assert.strictEqual(validateRouterBase('').ok, false);
});

test('index.html wires the guards: parseMemory, router check, stale-reply abort', () => {
  assert.match(indexHtml, /parseMemory\(localStorage\.getItem/);
  assert.match(indexHtml, /validateRouterBase\(\$\('baseUrl'\)\.value\)/);
  assert.match(indexHtml, /Your key was not sent/);
  assert.match(indexHtml, /AbortController/);
  assert.match(indexHtml, /seq !== renderSeq/);
  assert.match(indexHtml, /signal: ctrl\.signal/);
});
