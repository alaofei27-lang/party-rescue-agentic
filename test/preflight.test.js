'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const root = path.join(__dirname, '..');
const { normalizeBase, scanBody, checkStructure, runPreflight } = require('../scripts/preflight.js');
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'agent-manifest.json'), 'utf8'));
const network = JSON.parse(fs.readFileSync(path.join(root, 'party_rescue.network.json'), 'utf8'));
const links = JSON.parse(fs.readFileSync(path.join(root, 'links.json'), 'utf8'));

test('normalizeBase forces trailing slash, rejects non-http', () => {
  assert.strictEqual(normalizeBase('https://u.github.io/party-rescue'), 'https://u.github.io/party-rescue/');
  assert.strictEqual(normalizeBase('https://u.github.io/party-rescue/?x=1#y'), 'https://u.github.io/party-rescue/');
  assert.throws(() => normalizeBase('file:///tmp/site'));
});

test('scanBody catches leaks, passes clean bodies', () => {
  assert.ok(scanBody('a.js', 'fetch("http://localhost:3000")').length);
  assert.ok(scanBody('a.js', 'key sk-1234567890abcdef').length);
  assert.ok(scanBody('a.html', '<script src="/runtime.js">').length);
  assert.deepStrictEqual(scanBody('a.html', '<script src="runtime.js">'), []);
});

test('checkStructure agrees on shipped files, flags drift', () => {
  assert.deepStrictEqual(checkStructure(manifest, network, links), []);
  const drift = JSON.parse(JSON.stringify(network));
  drift.metadata.front_man = 'someone_else';
  assert.ok(checkStructure(manifest, drift, links).some(p => p.includes('front_man')));
  const peers = JSON.parse(JSON.stringify(manifest));
  peers.allowed_peers = ['https://evil.example'];
  assert.ok(checkStructure(peers, network, links).length);
});

/* Serve the real folder under a subpath, Pages-style (CORS + MIME),
   and run the preflight against it end to end. */
function serveSubpath() {
  const types = { '.html': 'text/html', '.json': 'application/json', '.js': 'application/javascript' };
  const server = http.createServer((req, res) => {
    const rel = decodeURIComponent(req.url.replace(/^\/party-rescue\//, ''));
    const file = path.join(root, rel);
    if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
      res.writeHead(404); return res.end('nope');
    }
    res.writeHead(200, {
      'Content-Type': types[path.extname(file)] || 'text/plain',
      'Access-Control-Allow-Origin': '*',
    });
    res.end(fs.readFileSync(file));
  });
  return new Promise(resolve => server.listen(0, '127.0.0.1', () =>
    resolve({ server, base: 'http://127.0.0.1:' + server.address().port + '/party-rescue' })));
}

test('preflight passes on Pages-style subpath serving of shipped files', async () => {
  const { server, base } = await serveSubpath();
  try {
    const r = await runPreflight(base);
    assert.deepStrictEqual(r.problems, []);
    assert.strictEqual(r.ok, true);
  } finally { server.close(); }
});

test('preflight fails loudly on 404 / wrong type / missing CORS', async () => {
  const fake = async (url) => ({
    status: url.endsWith('links.json') ? 404 : 200,
    headers: { get: (h) => h === 'content-type' ? 'text/plain' : null },
    text: async () => '{}',
  });
  const r = await runPreflight('https://u.github.io/party-rescue', fake);
  assert.strictEqual(r.ok, false);
  assert.ok(r.problems.some(p => p.includes('links.json: HTTP 404')));
  assert.ok(r.problems.some(p => p.includes('Content-Type')));
  assert.ok(r.problems.some(p => p.includes('Access-Control-Allow-Origin')));
});
