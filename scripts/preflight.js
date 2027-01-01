'use strict';
/* Deployment preflight for the Open Agentic static site.
   Usage: node scripts/preflight.js https://<user>.github.io/party-rescue/
   Checks what a judge/checker sees from the public URL: every published
   file reachable under the (sub)path, sane Content-Type, CORS header when
   an Origin is sent, manifest/network/links parse and agree on front_man,
   and no secrets / localhost / local paths / absolute asset refs leak.
   This does NOT replace the organizers' Stage 1 checker — run that too. */

const FILES = [
  { name: 'index.html', type: /text\/html/ },
  { name: 'agent-manifest.json', type: /application\/json/ },
  { name: 'party_rescue.network.json', type: /application\/json/ },
  { name: 'links.json', type: /application\/json/ },
  { name: 'runtime.js', type: /(application|text)\/javascript/ },
];

function normalizeBase(base) {
  const u = new URL(base); // throws on garbage — caller reports it
  if (!/^https?:$/.test(u.protocol)) throw new Error('base must be http(s), got ' + u.protocol);
  if (!u.pathname.endsWith('/')) u.pathname += '/';
  u.search = ''; u.hash = '';
  return u.toString();
}

/* Body scan: things that must never ship in a published file. */
function scanBody(name, body) {
  const problems = [];
  if (/sk-[A-Za-z0-9]{16,}/.test(body)) problems.push(name + ': key-shaped string');
  if (/Bearer\s+[A-Za-z0-9._-]{16,}/.test(body)) problems.push(name + ': bearer token');
  if (/\b(localhost|127\.0\.0\.1)\b/.test(body)) problems.push(name + ': localhost reference');
  if (/\/(home|Users)\/[A-Za-z0-9._-]+\//.test(body) || /(^|[\s"'(])[A-Za-z]:\\[A-Za-z]/.test(body))
    problems.push(name + ': local filesystem path');
  if (/(?:src|href)="\//.test(body)) problems.push(name + ': absolute asset path (breaks Pages subpath)');
  return problems;
}

/* Structural agreement between the three JSON files. Pure: unit-tested. */
function checkStructure(manifest, network, links) {
  const problems = [];
  const net = manifest && Array.isArray(manifest.networks) ? manifest.networks[0] : null;
  if (!net) problems.push('manifest: networks[0] missing');
  const front = net && net.front_man;
  if (!front) problems.push('manifest: networks[0].front_man missing');
  if (net && net.hocon !== 'party_rescue.network.json')
    problems.push('manifest: networks[0].hocon must name the published network file');
  if (!network || !network.metadata) problems.push('network: metadata missing');
  else if (front && network.metadata.front_man !== front)
    problems.push('network: metadata.front_man (' + network.metadata.front_man + ') != manifest front_man (' + front + ')');
  const tools = network && Array.isArray(network.tools) ? network.tools : [];
  const names = tools.map(t => t && t.name);
  if (front && !names.includes(front)) problems.push('network: no tool named front_man "' + front + '"');
  if (new Set(names).size !== names.length) problems.push('network: duplicate tool names');
  if (!links || links.version !== 1) problems.push('links: version must be 1');
  /* Peer declarations must agree everywhere: https tool refs,
     allowed_peers, link_labels, links bindings. Deny-by-default means
     no origin beyond the declared, used ones. */
  const toolUrls = [];
  for (const t of tools) for (const ref of (t && t.tools) || []) {
    if (typeof ref === 'string' && /^https:\/\//.test(ref)) toolUrls.push(ref);
  }
  const allowed = manifest && manifest.allowed_peers;
  if (!Array.isArray(allowed)) problems.push('manifest: allowed_peers must be an array');
  const allowedSet = new Set(Array.isArray(allowed) ? allowed : []);
  for (const origin of allowedSet) {
    if (!/^https:\/\/[^/]+$/.test(origin)) problems.push('manifest: allowed_peer not a bare https origin: ' + origin);
    if (!toolUrls.some(u => { try { return new URL(u).origin === origin; } catch { return false; } }))
      problems.push('manifest: allowed_peer unused by any tool ref: ' + origin);
  }
  for (const u of toolUrls) {
    let origin = null;
    try { origin = new URL(u).origin; } catch { problems.push('network: tool ref not a valid URL: ' + u); }
    if (origin && !allowedSet.has(origin)) problems.push('network: tool ref origin not in allowed_peers: ' + u);
  }
  const labels = (network && network.metadata && network.metadata.link_labels) || {};
  for (const u of Object.keys(labels)) {
    if (!toolUrls.includes(u)) problems.push('network: link_label without matching tool ref: ' + u);
  }
  for (const u of toolUrls) {
    if (!(u in labels)) problems.push('network: tool ref without link_label: ' + u);
  }
  const bindings = (links && links.networks && links.networks.party_rescue) || {};
  for (const [name, u] of Object.entries(bindings)) {
    if (!toolUrls.includes(u)) problems.push('links: binding ' + name + ' without matching tool ref: ' + u);
    if (String(u).replace(/\/$/, '').split('/').pop() !== name)
      problems.push('links: binding ' + name + ' points at a differently named network');
  }
  for (const u of toolUrls) {
    if (!Object.values(bindings).includes(u)) problems.push('links: tool ref without binding: ' + u);
  }
  if (!manifest || !manifest.peer_policy || manifest.peer_policy.mode !== 'deny-by-default')
    problems.push('manifest: peer_policy.mode must stay deny-by-default');
  return problems;
}

async function runPreflight(base, fetchImpl) {
  const doFetch = fetchImpl || fetch;
  const root = normalizeBase(base);
  const problems = [];
  const bodies = {};
  for (const f of FILES) {
    let res;
    try {
      res = await doFetch(root + f.name, { headers: { Origin: 'https://example.com' } });
    } catch (e) {
      problems.push(f.name + ': fetch failed (' + e.message + ')');
      continue;
    }
    if (res.status !== 200) { problems.push(f.name + ': HTTP ' + res.status); continue; }
    const ct = res.headers.get('content-type') || '';
    if (!f.type.test(ct)) problems.push(f.name + ': Content-Type "' + ct + '" (checker may refuse)');
    const acao = res.headers.get('access-control-allow-origin');
    if (!acao) problems.push(f.name + ': no Access-Control-Allow-Origin for cross-origin fetch');
    bodies[f.name] = await res.text();
    problems.push(...scanBody(f.name, bodies[f.name]));
  }
  const parse = (name) => {
    try { return JSON.parse(bodies[name]); }
    catch (e) { problems.push(name + ': JSON parse failed (' + e.message + ')'); return null; }
  };
  if (bodies['agent-manifest.json'] && bodies['party_rescue.network.json'] && bodies['links.json']) {
    const m = parse('agent-manifest.json'), n = parse('party_rescue.network.json'), l = parse('links.json');
    if (m && n && l) problems.push(...checkStructure(m, n, l));
  }
  return { base: root, ok: problems.length === 0, problems };
}

if (require.main === module) {
  const base = process.argv[2];
  if (!base) { console.error('usage: node scripts/preflight.js <public-base-url>'); process.exit(2); }
  runPreflight(base).then(r => {
    console.log('preflight ' + r.base);
    if (r.ok) console.log('OK — all files reachable, typed, CORS-open, consistent, clean. Still run the official Stage 1 checker.');
    else { for (const p of r.problems) console.log('FAIL ' + p); }
    process.exit(r.ok ? 0 : 1);
  }).catch(e => { console.error('preflight error: ' + e.message); process.exit(2); });
}

module.exports = { FILES, normalizeBase, scanBody, checkStructure, runPreflight };
