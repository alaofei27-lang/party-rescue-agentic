'use strict';
/* Peer neighbours (2027-01-01, Connections Map): MeetupWeave + Lingo
   Bridge declared consistently, loaded only after visitor consent,
   exact network-name match, fail closed, degrade to local plan. */
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'agent-manifest.json'), 'utf8'));
const network = JSON.parse(fs.readFileSync(path.join(root, 'party_rescue.network.json'), 'utf8'));
const links = JSON.parse(fs.readFileSync(path.join(root, 'links.json'), 'utf8'));
const { peerRefs, loadPeerNetwork } = require('../runtime.js');

const MEETUP = 'https://pythonzjw.github.io/meetup-weave/meetup_weave';
const LINGO = 'https://lingo-bridge-271272218381.us-central1.run.app/lingo_bridge';

test('declared peers are consistent across tools/allowed/labels/links', () => {
  const peers = peerRefs(network, manifest, links);
  assert.deepStrictEqual(peers.problems, []);
  assert.deepStrictEqual(peers.toolUrls.sort(), [LINGO, MEETUP].sort());
  const host = network.tools.find(t => t.name === 'party_host');
  assert.ok(host.tools.includes(MEETUP) && host.tools.includes(LINGO));
  assert.ok(host.instructions.includes('only after the visitor explicitly consents'));
  assert.deepStrictEqual(network.metadata.sly_data.allow, [], 'sly_data stays empty');
});

test('index page consent buttons name the destination origins', () => {
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  assert.ok(html.includes('pythonzjw.github.io'), 'MeetupWeave origin named before contact');
  assert.ok(html.includes('lingo-bridge-271272218381.us-central1.run.app'), 'Lingo origin named');
  assert.ok(html.includes('loadPeerNetwork(fetch'), 'peer load goes through the fail-closed loader');
});

function fakeFetch(routes) {
  const calls = [];
  const impl = async (url, opts) => {
    calls.push({ url, opts });
    const route = routes[url];
    if (!route) return { status: 404, url, json: async () => ({}) };
    return { status: route.status || 200, url: route.finalUrl || url,
      json: async () => route.body };
  };
  impl.calls = calls;
  return impl;
}

test('loadPeerNetwork resolves exact network name via peer manifest', async () => {
  const fetchImpl = fakeFetch({
    'https://pythonzjw.github.io/meetup-weave/agent-manifest.json': { body: {
      networks: [{ name: 'meetup_weave', front_man: 'meetup_coordinator',
        hocon: './meetup_weave.network.json', description: 'Find a time.',
        sample_queries: ['When can the most people attend?'] }] } },
    'https://pythonzjw.github.io/meetup-weave/meetup_weave.network.json': { body: {
      metadata: { description: 'Find a time.' },
      tools: [{ name: 'meetup_coordinator' }, { name: 'scheduler' }] } },
  });
  const peer = await loadPeerNetwork(fetchImpl, MEETUP);
  assert.strictEqual(peer.name, 'meetup_weave');
  assert.strictEqual(peer.frontMan, 'meetup_coordinator');
  assert.deepStrictEqual(peer.agents, ['meetup_coordinator', 'scheduler']);
  for (const c of fetchImpl.calls) {
    assert.strictEqual(c.opts.credentials, 'omit', 'no credentials to peer');
    assert.ok(!/[?&]/.test(c.url), 'no visitor data in peer URL: ' + c.url);
  }
});

test('loadPeerNetwork fails closed: wrong name, redirect, http error, non-https', async () => {
  const wrongName = fakeFetch({
    'https://pythonzjw.github.io/meetup-weave/agent-manifest.json': { body: {
      networks: [{ name: 'someone_else', front_man: 'x', hocon: './x.json' }] } },
  });
  await assert.rejects(loadPeerNetwork(wrongName, MEETUP), /no network named meetup_weave/);

  const redirected = fakeFetch({
    'https://pythonzjw.github.io/meetup-weave/agent-manifest.json': {
      finalUrl: 'https://evil.example/agent-manifest.json', body: { networks: [] } },
  });
  await assert.rejects(loadPeerNetwork(redirected, MEETUP), /redirected to another origin/);

  const down = fakeFetch({});
  await assert.rejects(loadPeerNetwork(down, LINGO), /peer manifest HTTP 404/);

  await assert.rejects(loadPeerNetwork(down, 'http://pythonzjw.github.io/meetup-weave/meetup_weave'),
    /must be https/);
});
