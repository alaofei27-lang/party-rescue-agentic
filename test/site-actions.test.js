'use strict';
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const manifest = JSON.parse(fs.readFileSync(path.join(root, 'agent-manifest.json'), 'utf8'));
const network = JSON.parse(fs.readFileSync(path.join(root, 'party_rescue.network.json'), 'utf8'));
const { SITE_ACTION_DEFS, executeSiteAction, agentToolDefinitions, runAgentOnModel,
  validateNetwork, conformanceReport } = require('../runtime.js');

test('manifest declares the grounded actions the network lists', () => {
  assert.deepStrictEqual(manifest.actions.agentTools, ['recommend_game', 'plan_evening']);
  assert.strictEqual(manifest.llm_router.byok_router, 'https://api.otari.ai/api/v1');
  const host = network.tools.find(t => t.name === 'party_host');
  for (const a of manifest.actions.agentTools) assert.ok(host.tools.includes('website_' + a));
  assert.deepStrictEqual(validateNetwork(network, manifest), []);
  const rep = conformanceReport(network, manifest);
  assert.strictEqual(rep.passed, rep.total, JSON.stringify(rep.checks.filter(c => !c.pass)));
});

test('site actions coerce untrusted model arguments, never throw', () => {
  const r = executeSiteAction('recommend_game',
    { description: '6 coworkers, two shy, no drinking, 30 minutes' }, []);
  assert.strictEqual(r.ok, true); assert.ok(r.game); assert.ok(r.honestMisfit);
  const p = executeSiteAction('plan_evening', { players: 'x', minutes: 99999, constraints: ['bogus'] }, null);
  assert.strictEqual(p.need.players, 6); assert.strictEqual(p.need.minutes, 240);
  assert.deepStrictEqual(p.need.constraints, []);
  assert.strictEqual(executeSiteAction('nope', {}, []).ok, false);
  assert.deepStrictEqual(agentToolDefinitions().map(t => t.function.name),
    SITE_ACTION_DEFS.map(d => 'website_' + d.name));
});

test('agent run: scripted model tool call executes locally, result returns', async () => {
  const seen = [];
  const fetchImpl = async (url, opts) => {
    const body = JSON.parse(opts.body); seen.push(body);
    if (seen.length === 1) return { ok: true, json: async () => ({ choices: [{ message: {
      role: 'assistant', content: null, tool_calls: [{ id: 'call_1', type: 'function',
        function: { name: 'website_recommend_game',
          arguments: JSON.stringify({ description: '8 coworkers, no drinking, 30 minutes' }) } }] } }] }) };
    return { ok: true, json: async () => ({ choices: [{ message: {
      role: 'assistant', content: 'Stage 1 check finished.' } }] }) };
  };
  const host = network.tools.find(t => t.name === 'party_host');
  const out = await runAgentOnModel({ fetchImpl, base: 'https://api.otari.ai/api/v1',
    key: 'fake', model: 'openai:gpt-4o-mini', instructions: host.instructions,
    userText: 'Please use one of your tools to help me.', memory: [] });
  assert.strictEqual(out.text, 'Stage 1 check finished.');
  assert.deepStrictEqual(out.toolCalls, ['website_recommend_game']);
  assert.strictEqual(seen[0].messages[0].content, host.instructions);
  assert.strictEqual(seen[0].tools.length, 2);
  const toolMsg = seen[1].messages.find(m => m.role === 'tool');
  assert.strictEqual(toolMsg.tool_call_id, 'call_1');
  assert.strictEqual(JSON.parse(toolMsg.content).ok, true);
});
