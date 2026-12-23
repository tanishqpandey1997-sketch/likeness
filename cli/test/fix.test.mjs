import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync, writeFileSync } from 'node:fs'; import { join } from 'node:path';
import { setup } from './pages.mjs';
test('fix writes CSS that really works, and design writes a DESIGN.md', async () => {
  const { p, run, dir } = setup(), part = k => join(dir, k + '.json');
  await Promise.all(['a', 'b', 'c', 'no', 'no2'].map(k => run(k.startsWith('no') ? 'no' : 'love', p[k], '--taste', part(k)))); for (const k of ['a', 'b', 'c', 'no', 'no2']) await run('import', part(k));
  const before = readFileSync(p.no, 'utf8'), [j, css, d] = await Promise.all([run('fix', p.no, '--json'), run('fix', p.no, '--css'), run('design')]), r = JSON.parse(j.out);
  assert.ok(r.after > r.before, j.out); assert.equal(r.after, r.kept.filter(k => !k.rest).length + r.before); assert.equal(readFileSync(p.no, 'utf8'), before, 'the page file is untouched');
  // The claim is checked from outside: paste the CSS into the page and run a normal check.
  const out = join(dir, 'fixed.html'); writeFileSync(out, before.replace('</style>', css.out + '</style>'));
  const c = JSON.parse((await run('check', out, '--json')).out); assert.equal(c.matched, r.after); assert.equal(c.total, r.total);
  assert.match(d.out, /^---\nversion: alpha/); assert.match(d.out, /tertiary: "#b8480a"/); assert.match(d.out, /## Do's and Don'ts/); assert.match(d.out, /Don't: purple/);
  // A page that already matches needs nothing.
  const same = await run('fix', p.a, '--css'); assert.equal(same.out, ''); assert.equal(same.code, 1);
});
