// What Likeness can do outside the browser window. The terminal command and the MCP server both use this.
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import '../engine.js';
import '../design.js';
import { openPage, toUrl } from './browser.mjs';

const L = globalThis.Likeness, D = globalThis.LikenessDesign, src = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
export const tasteFile = () => process.env.LIKENESS_TASTE || join(homedir(), '.likeness', 'taste.json');
const isSample = s => s.url.startsWith('sample:');
export const cleanUrl = u => { const x = new URL(toUrl(u)); return x.protocol === 'file:' ? x.href.split(/[?#]/)[0] : x.origin + x.pathname.replace(/\/$/, ''); };

export function parse(text) {
  let d; try { d = JSON.parse(text); } catch { throw new Error("That taste file isn't valid JSON."); }
  const sites = Array.isArray(d?.sites) ? d.sites : null;
  if (!sites || sites.some(s => typeof s?.url !== 'string' || !['love', 'hate'].includes(s.kind) || !s.m || typeof s.m !== 'object' || !Array.isArray(s.m.hues))) throw new Error("That doesn't look like a Likeness taste file.");
  return { version: 1, sites: sites.map(({ url, kind, m, at }) => ({ url, kind, m, at })), off: Array.isArray(d.off) ? d.off.filter(x => typeof x === 'string') : [] };
}
export function load(file = tasteFile()) { let t; try { t = readFileSync(file, 'utf8'); } catch (e) { if (e.code === 'ENOENT') return { version: 1, sites: [], off: [] }; throw e; } return parse(t); }
export function save(d, file = tasteFile()) { mkdirSync(dirname(file), { recursive: true }); const tmp = file + '.' + process.pid + '.tmp'; writeFileSync(tmp, JSON.stringify(d, null, 1)); renameSync(tmp, file); }
// Same rule as the extension: samples stop counting once 3 real sites are loved.
const used = sites => { const real = sites.filter(s => !isSample(s)); return real.filter(s => s.kind === 'love').length >= L.NEED ? real : sites; };
export const learn = d => L.learn(used(d.sites), d.off);

export async function teach(address, kind, file) {
  const p = await openPage(address);
  try {
    await p.run(src('engine.js') + ';1'); const m = await p.run('Likeness.measure().m'); if (m.thin) throw new Error('This page looks empty, so I learned nothing from it.');
    const d = load(file), url = cleanUrl(p.url); d.sites = [{ url, kind, m, at: Date.now() }, ...d.sites.filter(s => s.url !== url)]; save(d, file); return { url, kind, ...summary(d) };
  } finally { await p.close(); }
}
export function forget(address, file) { const d = load(file), url = address.startsWith('sample:') ? address : cleanUrl(address), n = d.sites.length; d.sites = d.sites.filter(s => s.url !== url); if (d.sites.length === n) throw new Error(`${url} isn't in your taste.`); save(d, file); return { url, ...summary(d) }; }

export function summary(d = load()) {
  const t = learn(d);
  return { ready: t.ready, loved: t.loves, turnedDown: t.hates, stillNeeded: Math.max(0, L.NEED - t.loves), habits: t.habits.map(h => ({ habit: h.title, off: h.off || undefined, seen: h.avoid ? `${h.hate.n} of ${h.hate.of} you turned down` : `${h.love.n} of ${h.love.of} you love` })), sites: d.sites.map(s => ({ url: s.url, kind: s.kind })) };
}
const need = t => { if (!t.ready) throw new Error(t.loves < L.NEED ? `I don't know your taste yet. Teach me ${L.NEED - t.loves} more you love: likeness love <website>` : 'The sites you love are all quite different. Add a few more, so I can find what they share.'); };
const verdict = (ok, n) => ok === n ? n < 3 ? 'Nothing looks wrong' : 'This looks like you' : ok / n >= .7 ? 'Mostly you' : ok / n >= .4 ? 'Partly you' : "This doesn't look like you";

export async function check(address, { file, shot } = {}) {
  const t = learn(load(file)); need(t); const p = await openPage(address);
  try {
    await p.run(src('engine.js') + ';' + src('marks.js') + ';1');
    const r = await p.run(`(() => {
      const t = ${JSON.stringify(t)}, { m, els } = Likeness.measure(); if (m.thin) return { thin: true }; let no = 0;
      const where = e => e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + [...e.classList].slice(0, 3).map(c => '.' + c).join('');
      const rows = Likeness.compare(m, t).map(r => r.ok ? r : { ...r, no: ++no, fix: Likeness.fixFor(r).text, els: Likeness.culprits(r, els) });
      if (${!!shot}) LikenessMarks.show(rows.filter(r => !r.ok), { bar: false });
      return { rows: rows.map(r => ({ ok: r.ok, no: r.no, habit: r.title, found: r.id === 'hue' ? r.got : Likeness.T[r.id].title[r.got], fix: r.fix, avoid: r.avoid, love: r.love, hate: r.hate, count: r.els?.length, places: r.els?.slice(0, 5).map(e => ({ selector: where(e), text: (e.innerText || '').trim().replace(/\\s+/g, ' ').slice(0, 40) })) })) };
    })()`);
    if (r.thin) throw new Error('This page looks empty, so I have nothing to check.');
    if (!r.rows.length) throw new Error("I couldn't compare this page with any of your habits.");
    if (shot) { await p.run('new Promise(r => setTimeout(r, 400))'); writeFileSync(shot, await p.shot()); }
    const good = r.rows.filter(x => x.ok);
    return { url: p.url, verdict: verdict(good.length, r.rows.length), matched: good.length, total: r.rows.length, fixes: r.rows.filter(x => !x.ok).map(x => ({ no: x.no, found: x.found, fix: x.fix, why: x.avoid ? `Seen on ${x.hate.n} of ${x.hate.of} you turned down` : `${x.habit} on ${x.love.n} of ${x.love.of} you love`, count: x.count, places: x.places })), matches: good.map(x => x.habit) };
  } finally { await p.close(); }
}

// Fix the page, prove it, and hand back the CSS. The page itself is never changed: the CSS is yours to use.
export async function fix(address, { file, shot } = {}) {
  const d = load(file), t = learn(d); need(t); const p = await openPage(address);
  try {
    await p.run(src('engine.js') + ';' + src('patch.js') + ';1'); if (await p.run('Likeness.measure().m.thin')) throw new Error('This page looks empty, so I have nothing to fix.');
    const wide = 'document.documentElement.scrollWidth - document.documentElement.clientWidth';
    const r = await p.run(`LikenessPatch.fix(${JSON.stringify(t)}, { accent: ${JSON.stringify(D.tokens(used(d.sites), t).accent)} })`);
    if (!r.wasTotal) throw new Error("I couldn't compare this page with any of your habits.");
    if (r.css) {
      if (shot) { await p.run('new Promise(r => setTimeout(r, 400))'); writeFileSync(shot, await p.shot()); }
      // The fixes were measured at desktop width. If they overflow a phone, they stay on wide screens.
      await p.size(390, 844); const after = await p.run(wide); await p.run('LikenessPatch.undo()'); if (after > await p.run(wide) + 2) { r.css = `@media (min-width: 768px) {\n${r.css}}\n`; r.wideOnly = true; }
    }
    const { rows, ...rest } = r; return { url: p.url, verdict: verdict(r.after, r.total), ...rest };
  } finally { await p.close(); }
}

// Your taste as a DESIGN.md, the file coding agents read before they design.
export function design(d = load()) { const t = learn(d); need(t); return D.md(used(d.sites), t); }

// Your taste as plain words, for any AI you can paste into.
export function brief(d = load()) {
  const t = learn(d); need(t); const on = t.habits.filter(h => !h.off), row = h => `- ${h.title} (${h.avoid ? `${h.hate.n} of ${h.hate.of} I turned down` : `${h.love.n} of ${h.love.of} I love`})${h.avoid ? '' : exact(h)}`;
  const likes = on.filter(h => !h.avoid), no = on.filter(h => h.avoid);
  return ['# My design taste', 'Follow this when you design or change a page for me. It was measured from real designs I picked, so do not add rules of your own to it.', likes.length && '## Do\n' + likes.map(row).join('\n'), no.length && "## Don't\n" + no.map(row).join('\n'), 'If something here clashes with readability or accessibility, tell me and keep the page readable.'].filter(Boolean).join('\n\n') + '\n';
}
const exact = h => { const f = L.fixFor(h).text; return /\d/.test(f) ? ' ' + f : ''; };
export const fixPrompt = r => 'Change this page so it matches my design taste. Keep the content and layout logic the same.\n\n' + r.fixes.map(f => `- ${f.fix} (${f.why})`).join('\n') + '\n';
