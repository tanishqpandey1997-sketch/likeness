import test from 'node:test'; import assert from 'node:assert/strict'; import { spawn } from 'node:child_process'; import { createInterface } from 'node:readline';
import { CLI, setup } from './pages.mjs';
test('an AI app can teach, read and check', async () => {
  const { p, env } = setup(), s = spawn(process.execPath, [CLI, 'mcp'], { env }), wait = new Map(); let id = 0;
  createInterface({ input: s.stdout }).on('line', l => { const m = JSON.parse(l); wait.get(m.id)?.(m); });
  const ask = (method, params) => new Promise(r => { wait.set(++id, r); s.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n'); }), tool = async (name, a = {}) => (await ask('tools/call', { name, arguments: a })).result;
  try {
    assert.equal((await ask('initialize', { protocolVersion: '2025-06-18' })).result.serverInfo.name, 'likeness'); assert.equal((await ask('tools/list')).result.tools.length, 4);
    assert.match((await tool('get_taste')).content[0].text, /Not ready/); assert.equal((await tool('check_page', { page: p.a })).isError, true);
    await Promise.all(['a', 'b', 'c'].map(k => tool('teach_taste', { page: p[k], verdict: 'love' })));   // sent together: none may be lost
    assert.match((await tool('get_taste')).content[0].text, /My design taste/); assert.ok(JSON.parse((await tool('check_page', { page: p.no })).content[0].text).fixes.length >= 4); assert.ok(JSON.parse((await tool('fix_page', { page: p.no })).content[0].text).css);
    assert.ok((await ask('tools/call', { name: 'constructor' })).error); assert.ok((await ask('nope')).error);
  } finally { s.kill(); }
});
