import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync, writeFileSync } from 'node:fs'; import { join } from 'node:path';
import { setup } from './pages.mjs';
test('teach, check, fix list and files', async () => {
  const { p, run, dir } = setup();
  let r = await run('check', p.a); assert.equal(r.code, 2); assert.match(r.err, /3 you love|3 more/);
  // taught side by side into separate files, then merged: quicker, and it tests import too
  const part = k => join(dir, k + '.json'), taught = await Promise.all(['a', 'b', 'c', 'no', 'no2'].map(k => run(k.startsWith('no') ? 'no' : 'love', p[k], '--taste', part(k)))); for (const t of taught) assert.equal(t.code, 0, t.err);
  for (const k of ['a', 'b', 'c', 'no', 'no2']) r = await run('import', part(k)); assert.match(r.out, /5 pages/); assert.match(r.out, /I know \d+ of your habits/);
  const [same, diff, shot] = await Promise.all([run('check', p.a, '--json', '--strict'), run('check', p.no, '--json', '--strict'), run('check', p.no, '--shot', join(dir, 's.png'))]);
  const s = JSON.parse(same.out), d = JSON.parse(diff.out); assert.equal(same.code, 0); assert.equal(s.verdict, 'This looks like you'); assert.equal(s.fixes.length, 0);
  assert.equal(diff.code, 1); assert.equal(d.verdict, "This doesn't look like you"); const all = d.fixes.map(f => f.fix).join(' ');
  for (const w of [/box corners to 0px/, /button corners to 0px/, /serif/, /left/, /400/]) assert.match(all, w); assert.ok(d.fixes.some(f => f.places.some(x => x.selector === 'div.card')));
  assert.equal(readFileSync(join(dir, 's.png')).subarray(1, 4).toString(), 'PNG'); assert.match(shot.out, /doesn't look like you/);
  r = await run('brief'); assert.match(r.out, /## Do/); assert.match(r.out, /Serif/);
  await run('export', join(dir, 'out.json')); r = await run('import', join(dir, 'out.json'), '--taste', join(dir, 'new.json')); assert.match(r.out, /5 pages/);
  r = await run('forget', p.no2); assert.equal(r.code, 0);
});
test('mistakes get a clear answer', async () => {
  const { p, run, dir } = setup(); writeFileSync(join(dir, 'bad.json'), '{"sites":[{"url":"x"}]}');
  const [a, b, c, d, e, f] = await Promise.all([run('love', p.empty), run('love', 'nope-file.html'), run('check'), run('dance'), run('import', join(dir, 'bad.json')), run('love', 'javascript:alert(1)')]);
  for (const x of [a, b, c, d, e, f]) { assert.equal(x.code, 2); assert.ok(x.err && !/ at /.test(x.err), x.err); }
  assert.match(a.err, /empty/);
});
