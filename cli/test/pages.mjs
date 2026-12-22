import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';
export const CLI = fileURLToPath(new URL('../likeness.mjs', import.meta.url));
const html = s => `<!doctype html><title>x</title><style>body{margin:0;padding:60px;background:#fff;color:#111;font:17px/1.6 Arial}h1{font:${s.w} 64px/1 ${s.f};text-align:${s.a}}a{display:inline-block;padding:14px 26px;background:${s.c};color:#fff;border-radius:${s.b}px;text-decoration:none}.card{display:inline-block;width:320px;height:220px;margin:40px 20px 0 0;padding:20px;background:#eee;border-radius:${s.r}px}</style><h1>Slow objects for quiet rooms</h1><p>Bowls, cups and vases, thrown by hand in small batches for people who like to take their time.</p><a href="#">See the collection</a><br><div class="card">A bowl for soup</div><div class="card">A cup for tea</div><div class="card">A vase for one stem</div>`;
const mine = { w: 400, f: 'Georgia, serif', a: 'left', c: '#b8480a', b: 0, r: 0 }, other = { w: 800, f: 'Arial, sans-serif', a: 'center', c: '#7c3aed', b: 99, r: 28 };
export function setup() {
  const dir = mkdtempSync(join(tmpdir(), 'likeness-test-')), w = (n, s) => { const p = join(dir, n); writeFileSync(p, typeof s === 'string' ? s : html(s)); return p; };
  const p = { a: w('a.html', mine), b: w('b.html', mine), c: w('c.html', mine), no: w('no.html', other), no2: w('no2.html', other), empty: w('empty.html', '<!doctype html><title>x</title>') }, env = { ...process.env, LIKENESS_TASTE: join(dir, 'taste.json'), NO_COLOR: '1' };
  const run = (...a) => new Promise(r => execFile(process.execPath, [CLI, ...a], { env }, (e, out, err) => r({ code: e ? e.code : 0, out, err })));
  return { dir, p, env, run };
}
