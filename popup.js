const $ = s => document.querySelector(s), view = $('#view'), note = $('#note'), foot = $('#foot');
const L = globalThis.Likeness, F = globalThis.LikenessFace, { el, plural, upper, duo, evidence, issues } = globalThis.LikenessPanel, S = globalThis.LikenessSamples;
let tab, sites = [], off = [], current = 'check', result = null, fixed = null, blocked = '', quiz = null;

const cleanUrl = u => { const x = new URL(u); return x.origin + x.pathname.replace(/\/$/, ''); };
const sample = u => u.startsWith('sample:') ? S.list[+u.slice(7)] : null;
const label = u => { const d = sample(u); if (d) return d.name; const x = new URL(u); return x.protocol === 'file:' ? decodeURI(x.pathname.split('/').pop()) : x.host.replace(/^www\./, '') + (x.pathname.length > 1 ? x.pathname.replace(/\/$/, '') : ''); };
const save = () => chrome.storage.local.set({ sites, off });
// Samples only get you started. Once 3 real sites are loved, only real sites count.
const used = () => { const real = sites.filter(s => !sample(s.url)); return real.filter(s => s.kind === 'love').length >= L.NEED ? real : sites; };
const taste = () => L.learn(used(), off);
const list = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a.at(-1);
const pic = s => { const d = sample(s.url); return d ? S.draw(d) : s.shot ? el('img', { className: 'shot', src: s.shot, alt: '' }) : el('span', { className: 'shot' }); };

async function inPage(func, ...args) {
  await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ['engine.js', 'marks.js', 'patch.js'] });
  const [r] = await chrome.scripting.executeScript({ target: { tabId: tab.id }, func, args });
  return r.result;
}
const clearPage = () => { LikenessMarks.clear(); LikenessPatch.undo(); };
const readPage = () => { LikenessMarks.clear(); LikenessPatch.undo(); return Likeness.measure().m; };
function checkPage(t) {
  LikenessMarks.clear(); LikenessPatch.undo();
  const { m, els } = Likeness.measure(); let no = 0;
  const rows = Likeness.compare(m, t).map(r => {
    if (r.ok) return { row: r, els: [] };
    const fix = Likeness.fixFor(r);
    return { row: { ...r, no: ++no, fix: fix.text }, no, fix: fix.text, els: Likeness.culprits(r, els) };
  });
  const drawn = LikenessMarks.show(rows.filter(r => !r.row.ok), { bar: true });
  return rows.map(r => ({ ...r.row, places: drawn[r.no] || 0 }));
}

function fixPage(t, accent) { LikenessMarks.clear(); return LikenessPatch.fix(t, { accent }); }

async function thumb() {
  try {
    const src = await chrome.tabs.captureVisibleTab(tab.windowId, { format: 'jpeg', quality: 70 });
    const bmp = await createImageBitmap(await (await fetch(src)).blob());
    const c = new OffscreenCanvas(192, Math.round(192 * bmp.height / bmp.width));
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    const b = await c.convertToBlob({ type: 'image/jpeg', quality: .75 });
    return await new Promise(r => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(b); });
  } catch { return ''; }
}

/* ---------- remembering the last check, so closing the popup to look at the page loses nothing ---------- */
const key = () => 'check:' + tab.id;
const remember = () => chrome.storage.session.set({ [key()]: result && { url: tab.url, result, fixed } });
async function recall() {
  const r = (await chrome.storage.session.get(key()))[key()]; if (!r || r.url !== tab.url) return;
  // The marks go away when the page reloads. Then the old answer may be wrong too.
  const there = await inPage(() => !!document.getElementById('likeness-marks') || LikenessPatch.active()).catch(() => false);
  if (there) ({ result, fixed } = r); else chrome.storage.session.remove(key());
}
async function forget() { result = null; fixed = null; await remember(); }

/* ---------- saving ---------- */
function say(text, undo) {
  note.replaceChildren(text, ...(undo ? [' ', el('button', { className: 'text', textContent: 'Undo', onclick: undo })] : []));
}
async function change(next, text) {
  const before = sites; sites = next; if (!blocked) { if (result) await inPage(clearPage).catch(() => {}); await forget(); } await save();
  draw(); say(text, async () => { sites = before; await save(); draw(); say('Undone.'); });
}
async function vote(kind) {
  const url = cleanUrl(tab.url), had = sites.find(s => s.url === url);
  if (had && had.kind === kind) return change(sites.filter(s => s !== had), 'Removed from your taste.');
  say('Reading the page…');
  let m; try { m = await inPage(readPage); } catch { return say("I couldn't read this page. Reload it and try again."); }
  if (m.thin) return say('This page looks empty. Let it load, then try again.');
  const shot = await thumb();
  await change([{ url, kind, m, shot, at: Date.now() }, ...sites.filter(s => s.url !== url)], kind === 'love' ? 'Saved as loved.' : 'Saved as not you.');
}
function syncFoot() {
  foot.hidden = !!blocked || !!quiz || (current === 'check' && !!result); if (foot.hidden) return;
  const s = sites.find(x => x.url === cleanUrl(tab.url));
  for (const k of ['love', 'hate']) $('#' + k).setAttribute('aria-pressed', String(!!s && s.kind === k));
  note.textContent = s ? 'This site is part of your taste.' : 'What do you think of this page?';
}

function file(name, text, type) { const href = URL.createObjectURL(new Blob([text], { type })); el('a', { href, download: name }).click(); setTimeout(() => URL.revokeObjectURL(href), 1000); }

/* ---------- views ---------- */
const solo = (known, bins = {}) => { const d = el('div', { className: 'solo' }); d.append(F.create(bins, { known, label: known < 3 ? 'Your portrait, not finished yet' : 'Your portrait, drawn from your taste' })); return d; };
const startQuiz = () => { quiz = S.list.map((d, i) => i).filter(i => !sites.some(s => s.url === 'sample:' + i)); draw(); };

function drawQuiz() {
  const i = quiz[0], d = S.list[i], n = S.list.length;
  const go = kind => { if (kind) { sites = [{ url: d.url, kind, m: d.m, shot: '', at: Date.now() }, ...sites]; save(); } quiz.shift(); const t = taste(); if (!quiz.length || (t.ready && t.loves >= L.NEED && t.hates >= 2)) { quiz = null; result = null; current = 'taste'; } draw(); view.querySelector('.pick button')?.focus({ focusVisible: false }); };
  const card = el('div', { className: 'card' }, S.draw(d)), pick = (kind, id, t) => { const b = el('button', { onclick: () => go(kind) }); b.append($('#' + id + ' svg').cloneNode(true), t); return b; };
  const l = sites.filter(s => s.kind === 'love').length, h = sites.filter(s => s.kind === 'hate').length;
  view.append(el('p', { className: 'count', textContent: `Design ${n - quiz.length + 1} of ${n}` }), card,
    el('h1', { textContent: 'Would you make this?' }), el('div', { className: 'pick' }, pick('love', 'love', 'Love it'), pick('hate', 'hate', 'Not me')),
    el('p', { className: 'lead', style: 'margin-top:16px', textContent: `${Math.min(l, 3)} of 3 loved, ${Math.min(h, 2)} of 2 turned down` }),
    el('button', { className: 'text mid', textContent: 'Skip this one', onclick: () => go() }), el('button', { className: 'text mid', style: 'margin-top:0', textContent: 'Stop here', onclick: () => { quiz = null; draw(); } }));
}

function drawCheck() {
  const t = taste();
  if (blocked) return view.append(solo(0), el('h1', { textContent: "I can't read this page" }), el('p', { className: 'lead', textContent: blocked }));
  if (!t.ready) {
    const loved = used().filter(s => s.kind === 'love').reverse(), left = Math.max(0, L.NEED - t.loves);
    return view.append(solo(Math.min(2, t.loves)),
      el('h1', { textContent: !left ? 'I need a clearer pattern' : t.loves ? `${plural(left, 'more site')} to finish your portrait` : 'Love 3 sites and I\'ll draw your taste' }),
      el('p', { className: 'lead', textContent: left ? 'Open a site you love, then press Love it below.' : 'The sites you saved are all quite different. Add a few more and I should find what they share.' }),
      ...(left ? [el('ul', { className: 'dots', ariaLabel: `${t.loves} of 3 loved` }, ...[0, 1, 2].map(i => el('li', { className: loved[i] ? 'on' : '' }, ...(loved[i] ? [pic(loved[i])] : []))))] : []),
      el('button', { className: 'text mid', textContent: 'No sites in mind? Pick from samples', onclick: startQuiz }));
  }
  const you = F.ofTaste(used(), t), d = duo(label(tab.url)); d.set(you, 3, result); view.append(d.node);
  if (!result) {
    return view.append(el('h1', { textContent: 'Does this page look like you?' }),
      el('p', { className: 'lead', textContent: `I'll check it against ${plural(t.habits.filter(h => !h.off).length, 'habit')} of yours.` }),
      el('button', { className: 'big', id: 'go', textContent: 'Check this page', onclick: runCheck }),
      ...(t.hates < 2 ? [el('p', { className: 'lead', style: 'margin-top:12px', textContent: 'Add 2 sites you dislike for a sharper answer.' })] : []));
  }
  if (fixed) return drawFixed();
  const bad = result.filter(r => !r.ok), good = result.filter(r => r.ok);
  view.classList.add('done');
  view.append(el('h1', { id: 'verdict', tabIndex: -1, textContent: F.verdict(result) }),
    el('p', { className: 'lead', textContent: `${good.length} of ${plural(result.length, 'habit')} match${result.length === 1 ? 'es' : ''}.` + (result.length < 3 ? " That's too few to be sure. Teach me more." : '') }));
  if (bad.length) {
    const pv = el('button', { className: 'big', id: 'fix', textContent: 'Fix this page', onclick: runFix });
    const cp = el('button', { className: 'big soft', id: 'copy', textContent: 'Copy for AI', onclick: async () => { await navigator.clipboard.writeText(prompt(bad)); cp.textContent = 'Copied'; setTimeout(() => cp.textContent = 'Copy for AI', 1800); } });
    const acts = el('div', { className: 'acts' }, pv, cp);
    view.append(acts, issues(result, { point: d.point, onpick: n => inPage(n => LikenessMarks.focus(n), n) }));
  }
  if (good.length) view.append(el('h2', { textContent: 'Already you' }), el('p', { style: 'color:var(--color-graphite)', textContent: upper(list(good.map(r => r.say))) + '.' }));
  view.append(el('button', { className: 'text mid', id: 'clear', textContent: bad.length ? 'Clear marks and start over' : 'Start over', onclick: async () => { await inPage(clearPage); await forget(); draw(); } }));
}
const prompt = bad => 'Change this page so it matches my design taste. Keep the content and layout logic the same.\n\n' + bad.map(r => `- ${r.fix} (${evidence(r)})`).join('\n');

async function runCheck(e) {
  if (e) { e.target.disabled = true; e.target.textContent = 'Checking…'; } fixed = null;
  try { result = await inPage(checkPage, taste()); await remember(); } catch { blocked = 'The browser blocked it. Reload the page and try again.'; }
  draw(); $('#verdict')?.focus({ focusVisible: false });
}

async function runFix(e) {
  e.target.disabled = true; e.target.textContent = 'Fixing…';
  try { const t = taste(); fixed = await inPage(fixPage, t, LikenessDesign.tokens(used(), t).accent); await remember(); } catch { blocked = 'The browser blocked it. Reload the page and try again.'; }
  draw(); $('#verdict')?.focus({ focusVisible: false });
}
// After fixing: what matched before, what matches now, and what still needs a person.
function drawFixed() {
  const t = taste(), d = view.querySelector('.duo'), n = fixed.kept.length, back = async () => { fixed = null; await runCheck(); };
  const fresh = duo(label(tab.url)); let no = 0; fresh.set(F.ofTaste(used(), t), 3, fixed.rows.map(r => r.ok ? r : { ...r, no: ++no })); d.replaceWith(fresh.node); view.classList.add('done');
  view.append(el('h1', { id: 'verdict', tabIndex: -1, textContent: n ? F.verdict(fixed.rows) : "I couldn't fix this safely" }), el('p', { className: 'lead', textContent: n ? `${fixed.before} of ${fixed.wasTotal} matched before. Now ${fixed.after} of ${fixed.total} do.` : 'Nothing was changed. These need a design decision.' }));
  const copy = (id, cls, text, get) => { const b = el('button', { className: 'big ' + cls, id, textContent: text, onclick: async () => { await navigator.clipboard.writeText(get()); b.textContent = 'Copied'; setTimeout(() => b.textContent = text, 1800); } }); return b; };
  const ai = copy('copy', n ? 'soft' : '', 'Copy for AI', () => prompt(result.filter(r => !r.ok)) + (fixed.css ? '\n\nThis CSS was tested on the live page. Move it into the source, where these styles belong:\n\n' + fixed.css : ''));
  const acts = el('div', { className: 'acts' }, ...(n ? [copy('css', '', 'Copy CSS', () => fixed.css), ai] : [ai])); if (!n) acts.style.gridTemplateColumns = '1fr'; view.append(acts);
  const rows = (title, l, sub) => l.length ? [el('h2', { textContent: title }), el('ul', { className: 'rows' }, ...l.map(x => el('li', {}, el('div', {}, el('b', { className: 'wrap', textContent: x.fix }), sub(x) ? el('small', { textContent: sub(x) }) : null))))] : [];
  view.append(...rows('Fixed and measured again', fixed.kept, x => x.rest ? `${x.of - x.rest} of ${plural(x.of, 'spot')} done.` : ''), ...rows('Left for you', fixed.left, x => x.why), el('button', { className: 'text mid', id: 'undo', textContent: n ? 'Undo and show the marks' : 'Back to the marks', onclick: back }));
}

function drawTaste() {
  const t = taste(), n = used().filter(s => sample(s.url)).length;
  if (!t.habits.length) return view.append(solo(Math.min(2, t.loves)), el('h1', { textContent: 'Your portrait starts here' }), el('p', { className: 'lead', textContent: 'Love 3 sites and your habits will show up here.' }), el('button', { className: 'big', textContent: 'Pick from samples', onclick: startQuiz }));
  view.append(solo(3, F.ofTaste(used(), t)), el('h1', { textContent: 'This is your taste' }), el('p', { className: 'lead', textContent: n ? 'Drawn from samples so far. It gets truer once you love 3 real sites.' : "If I got one wrong, switch it off." }),
    el('ul', { className: 'rows' }, ...t.habits.map(h => { const sw = el('button', { className: 'switch', onclick: async () => { off = h.off ? off.filter(k => k !== h.key) : [...off, h.key]; const saved = Promise.all([forget(), save()]), y = view.scrollTop; draw(); view.scrollTop = y; view.querySelector(`[data-key="${h.key}"]`)?.focus(); await saved; } }, el('i'));
      sw.setAttribute('role', 'switch'); sw.setAttribute('aria-checked', String(!h.off)); sw.setAttribute('aria-label', h.title); sw.dataset.key = h.key;
      return el('li', { className: h.off ? 'off' : '' }, el('div', {}, el('b', { textContent: h.title }), el('small', { textContent: h.off ? 'Switched off' : h.avoid ? `On ${h.hate.n} of ${h.hate.of} you turned down` : `On ${h.love.n} of ${h.love.of} you love` })), sw); })));
  if (t.ready) view.append(el('button', { className: 'big', id: 'design', textContent: 'Save as DESIGN.md', onclick: () => { file('DESIGN.md', LikenessDesign.md(used(), t), 'text/markdown'); say('Saved. Put it in your project and your AI will follow it.'); } }));
  if (t.blurred.length) view.append(el('h2', { textContent: "What I'm ignoring" }), el('p', { style: 'color:var(--color-graphite)', textContent: `Sites you turned down do these just as often: ${list(t.blurred.map(b => b.say))}.` }));
}

function drawSaved() {
  if (!sites.length) return view.append(solo(0), el('h1', { textContent: 'No sites saved yet' }), el('p', { className: 'lead', textContent: 'Open any site and press Love it or Not me.' }));
  view.append(el('h1', { className: 'top', textContent: 'What I learned from' }));
  for (const [kind, title] of [['love', 'You love'], ['hate', 'Not you']]) {
    const s = sites.filter(x => x.kind === kind); if (!s.length) continue;
    view.append(el('h2', { textContent: `${title} (${s.length})` }), el('ul', { className: 'rows site' }, ...s.map(x => el('li', {}, pic(x), el('div', {}, el('b', { textContent: label(x.url), title: label(x.url) }), sample(x.url) ? el('small', { textContent: used().includes(x) ? 'Sample' : 'Sample, no longer used' }) : null),
      el('button', { className: 'text', textContent: 'Remove', ariaLabel: 'Remove ' + label(x.url), onclick: () => change(sites.filter(y => y !== x), 'Removed.') })))));
  }
  view.append(el('button', { className: 'text mid', id: 'export', textContent: 'Save my taste as a file', onclick: () => {
    file('likeness-taste.json', JSON.stringify({ version: 1, sites: sites.map(({ url, kind, m, at }) => ({ url, kind, m, at })), off }, null, 1), 'application/json'); say('Saved. Use it in the terminal with: likeness import');
  } }));
}

function draw() {
  syncFoot(); view.replaceChildren(); view.classList.remove('done'); view.scrollTop = 0;
  for (const b of document.querySelectorAll('nav button')) { const on = b.id === 't-' + current; b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; if (on) view.setAttribute('aria-labelledby', b.id); }
  quiz ? drawQuiz() : ({ check: drawCheck, taste: drawTaste, saved: drawSaved })[current]();
}

(async () => {
  [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  ({ sites = [], off = [] } = await chrome.storage.local.get(['sites', 'off']));
  if (!/^(https?|file):/.test(tab?.url || '')) blocked = 'Browser pages like settings and new tabs are off limits. Open any website and try again.';
  else if (/^https:\/\/(chromewebstore\.google\.com|chrome\.google\.com\/webstore)/.test(tab.url)) blocked = "Chrome doesn't let extensions read its own store. Open any other website.";
  $('#love').onclick = () => vote('love'); $('#hate').onclick = () => vote('hate');
  const tabs = [...document.querySelectorAll('nav button')];
  tabs.forEach((b, i) => { b.onclick = () => { current = b.id.slice(2); quiz = null; draw(); }; b.onkeydown = e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { const n = tabs[(i + d + 3) % 3]; n.click(); n.focus(); } }; });
  if (!blocked) await recall();
  draw();
})();
