'use strict';
/* Regression: modern prefixed API keys (sk-proj-…, sk-ant-api03-…) used to
   leak verbatim into exported traces, and the conformance no-secrets check
   still reported pass, because both only knew bare sk-<alnum>. Secrets used
   as object key names were not redacted either. Fake shapes below are built
   by concatenation so no literal credential shape sits in the repo. */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { sanitizeTrace, conformanceReport, containsSecret } = require('../runtime.js');

const A = 'A'.repeat(24);
const B = 'b'.repeat(30);

test('prefixed sk- keys are redacted from trace values', () => {
  const fakes = ['sk-proj-' + A, 'sk-ant-api03-' + A, 'sk-live-' + A, 'sk-' + A];
  for (const fake of fakes) {
    const clean = JSON.stringify(sanitizeTrace({ note: 'key is ' + fake + ' ok', keep: 'Silent Sketch Relay' }));
    assert.ok(!clean.includes(fake), 'leaked: ' + fake.slice(0, 12));
    assert.ok(clean.includes('Silent Sketch Relay'), 'normal content must survive');
  }
});

test('a secret used as an object key name is redacted, nested too', () => {
  const fake = 'sk-proj-' + A;
  const clean = JSON.stringify(sanitizeTrace({ [fake]: 'x', nested: [{ [fake]: 1 }] }));
  assert.ok(!clean.includes(fake), clean);
});

test('other provider shapes are redacted (Doubao critique)', () => {
  const fakes = [
    'ghp_' + B, 'github_pat_' + B, 'glpat-' + B, 'xoxb-1234567890-' + B,
    'AIza' + B, 'xai-' + B, 'AKIA' + 'C'.repeat(16), 'ASIA' + 'D'.repeat(16),
    'eyJ' + A + '.' + A + '.' + A,
    '-----BEGIN RSA PRIVATE KEY-----\n' + B + '\n-----END RSA PRIVATE KEY-----',
    'Basic ' + Buffer.from('user:pass').toString('base64'),
    'https://router.example/v1?api_key=' + B + '&x=1',
  ];
  for (const fake of fakes) {
    const clean = JSON.stringify(sanitizeTrace({ note: 'see ' + fake + ' end' }));
    assert.ok(!clean.includes(B) && !clean.includes(fake), 'leaked shape: ' + fake.slice(0, 14));
    assert.ok(containsSecret(fake), 'detector missed shape: ' + fake.slice(0, 14));
  }
});

test('conformance no-secrets fails on an injected prefixed key, real files still pass', () => {
  const root = path.join(__dirname, '..');
  const network = JSON.parse(fs.readFileSync(path.join(root, 'party_rescue.network.json'), 'utf8'));
  const manifest = JSON.parse(fs.readFileSync(path.join(root, 'agent-manifest.json'), 'utf8'));
  const byId = rep => rep.checks.find(c => c.id === 'no-secrets').pass;
  assert.strictEqual(byId(conformanceReport(network, manifest)), true, 'real files must stay clean');
  const dirty = JSON.parse(JSON.stringify(network));
  dirty.tools[0].instructions += ' fallback key sk-proj-' + A;
  assert.strictEqual(byId(conformanceReport(dirty, manifest)), false, 'injected key must fail the check');
});

test('normal prose is not redacted', () => {
  const prose = 'sketch night, risk-free, task-force, skate party, '
    + 'id 550e8400-e29b-41d4-a716-446655440000, Silent Sketch Relay';
  const clean = JSON.stringify(sanitizeTrace({ note: prose }));
  assert.ok(clean.includes(prose), clean);
  assert.strictEqual(containsSecret(prose), false);
});
