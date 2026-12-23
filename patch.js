/* Fixes a page to match a taste, then measures it again to prove it.
   Each fix is tried on its own. It stays only if the habit now matches, nothing that matched has broken,
   no text got harder to read and nothing spills out of the page. A fix that solves most spots but not all stays too,
   and says how many are left. The habit still counts as not matching. */
(() => {
  if (globalThis.LikenessPatch) return;
  const L = globalThis.Likeness, { rgba, oklch, hueOf, hex, contrast, COLOUR_RE } = L.colour, root = document.documentElement;
  const STACK = { serif: 'Georgia, "Times New Roman", serif', sans: 'ui-sans-serif, system-ui, sans-serif', mono: 'ui-monospace, Menlo, monospace' };
  const WHY = { align: 'The text and buttons around the headline have to move with it.', css: 'This needs a design decision, not just CSS.', still: "CSS alone didn't change it enough.", read: 'It would make some text hard to read.', fit: "It wouldn't fit on the page.", broke: 'It would break another habit of yours.' };
  let sheet = null;
  // A constructed stylesheet also works on sites that block inline styles.
  const set = css => { if (!sheet) { sheet = new CSSStyleSheet(); document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet]; } sheet.replaceSync(css); };
  const undo = () => { if (sheet) document.adoptedStyleSheets = document.adoptedStyleSheets.filter(s => s !== sheet); sheet = null; };
  const block = el => el.closest('h1,h2,h3,h4,h5,h6,p') || el, r2 = n => Math.round(n * 100) / 100;
  const best = bg => contrast([255, 255, 255, 1], bg) >= contrast([17, 17, 17, 1], bg) ? '#ffffff' : '#111111';

  const need = t => t.size >= 24 || (t.size >= 18.66 && t.weight >= 700) ? 3 : 4.5;   // WCAG AA

  /* ---------- short selectors that match these elements and no others ---------- */
  // Utility classes such as "w-max" or "px-4" say nothing about what an element is, so they never stand alone.
  const UTIL = /[:[\]/]|^-|^!|^(w|h|m|mx|my|mt|mb|ml|mr|p|px|py|pt|pb|pl|pr|min|max|size|flex|grid|gap|inset|top|left|right|bottom|start|end|z|text|bg|font|rounded|border|shadow|items|justify|content|self|place|col|row|space|leading|tracking|overflow|relative|absolute|fixed|sticky|static|block|inline|hidden|isolate|order|grow|shrink|basis|opacity|transition|duration|ease|delay|animate|cursor|select|whitespace|break|truncate|uppercase|lowercase|capitalize|italic|underline|antialiased|object|aspect|container|ring|outline|fill|stroke|from|via|to|transform|translate|scale|rotate|origin|pointer|group|peer|sr|not|u|is|has|js)(-|$)/;
  const PLAIN = /^(h[1-6]|button)$/;
  function selectors(els) {
    const want = new Set([...els].filter(e => e.getRootNode() === document)), left = new Set(want), out = [];
    const only = s => { let n; try { n = document.querySelectorAll(s); } catch { return 0; } return n.length && [...n].every(e => want.has(e)) ? n.length : 0; };
    const tag = e => e.tagName.toLowerCase(), names = e => [...(e.id && !/\d{3}|:/.test(e.id) ? ['#' + CSS.escape(e.id)] : []), ...[...e.classList].filter(c => !UTIL.test(c)).map(c => '.' + CSS.escape(c))];
    for (const e of want) {
      if (!left.has(e)) continue;
      const own = names(e), tries = [...(PLAIN.test(tag(e)) ? [tag(e)] : []), ...own, ...own.map(n => n[0] === '.' ? tag(e) + n : n), ...(own.length > 1 ? [own.filter(n => n[0] === '.').join('')] : [])];
      const nth = `${tag(e)}:nth-child(${e.parentElement ? [...e.parentElement.children].indexOf(e) + 1 : 1})`;
      for (let a = e.parentElement, i = 0; a && a !== root && i < 8; a = a.parentElement, i++) for (const n of [...names(a), ...(/^(body|main|header|footer|nav)$/.test(tag(a)) ? [tag(a)] : [])]) { for (const o of own.length ? own : [tag(e)]) tries.push(`${n} ${o}`); if (i < 2) tries.push(i ? `${n} > ${tag(e.parentElement)} > ${nth}` : `${n} > ${nth}`); }
      // Tailwind pages have only utilities. The full list is long, but together it does name one kind of element.
      for (const all of [[...e.classList].filter(c => !/[:[\]]/.test(c)), [...e.classList]]) if (all.length > 2 && all.join('.').length < 500) tries.push(tag(e) + all.map(c => '.' + CSS.escape(c)).join(''));
      const s = [...new Set(tries)].map(t => [t, only(t)]).filter(x => x[1]).sort((a, b) => b[1] - a[1] || a[0].length - b[0].length)[0]?.[0];
      if (!s) { left.delete(e); continue; } // no name worth pasting: leave it to a person
      out.push(s); for (const x of document.querySelectorAll(s)) left.delete(x);
    }
    return out;
  }

  /* ---------- one plan per habit: which elements get which CSS ---------- */
  const PLAN = {
    corners: (r, x) => [[x.off, { 'border-radius': Math.round(r.value) + 'px' }]],
    button: (r, x) => [[x.off, { 'border-radius': r.bin === 'pill' ? '999px' : Math.round(r.value) + 'px' }]],
    shadows: (r, x) => r.bin === 'flat' ? [[x.off, { 'box-shadow': 'none' }]] : [[x.els.cards.filter(c => !c.shadow).map(c => c.el), { 'box-shadow': '0 10px 30px rgba(0, 0, 0, .1)' }]],
    headWeight: (r, x) => [[x.raw(t => L.T.headWeight.bin(t.weight) !== r.bin), { 'font-weight': String(r.value) }]],
    headType: (r, x) => [[x.raw(() => true), { 'font-family': STACK[r.bin] }]],
    caps: (r, x) => r.bin === 'no' ? [[x.off, { 'text-transform': 'none' }]] : null,
    headSize: (r, x) => {
      // Every headline moves by the same amount, so their order stays.
      const k = r.value / x.m.headSize, by = new Map();
      for (const el of x.raw(() => true)) { const s = parseFloat(getComputedStyle(el).fontSize), l = parseFloat(getComputedStyle(el).lineHeight) / s; const key = Math.round(s * k) + '|' + (l ? r2(Math.min(l, 1.3)) : 1.1); by.set(key, [...(by.get(key) || []), el]); }
      return [...by].map(([key, els]) => { const [s, l] = key.split('|'); return [els, { 'font-size': s > 40 ? `clamp(${Math.round(Math.max(28, s * .5))}px, ${r2(s / 14.4)}vw, ${s}px)` : s + 'px', 'line-height': l }]; });
    },
    gradients: (r, x) => r.bin !== 'no' ? null : x.els.gradients.map(el => flat(el, x)),
    hue: (r, x) => {
      const out = [], list = x.els.hueEls[r.bin] || [], swap = x.accent && hueOf(rgba(x.accent)) !== r.bin ? x.accent : x.m.pal.ink;
      for (const { el, where } of list) {
        if (where === 'gradient') out.push(flat(el, x, swap));
        else if (where === 'text') { const t = x.els.texts.find(t => t.el === el); if (!t || list.some(o => o.el === t.on)) continue; out.push([[el], { color: [swap, x.m.pal.ink, best(t.bg)].find(c => contrast(rgba(c), t.bg) >= need(t)) || best(t.bg) }]); }
        else if (el.getBoundingClientRect().width < innerWidth * .95) { out.push([[el], { 'background-color': swap }]); const inside = x.els.texts.filter(t => t.on === el && contrast(t.col, rgba(swap)) < 4.5).map(t => t.el); if (inside.length) out.push([inside, { color: best(rgba(swap)) }]); }
      }
      return out;
    }
  };
  function flat(el, x, colour) {
    const cs = getComputedStyle(el), stops = (cs.backgroundImage.match(COLOUR_RE) || []).map(rgba).filter(c => c[3] > .5), strong = stops.filter(c => oklch(c).C > .09);
    if (/text/.test(cs.backgroundClip) || /text/.test(cs.webkitBackgroundClip)) { const c = colour || x.m.pal.ink; return [[el], { 'background-image': 'none', color: c, '-webkit-text-fill-color': c }]; }
    const text = x.els.texts.filter(t => el.contains(t.el)), hard = c => Math.min(21, ...text.map(t => contrast(t.col, c)));
    return [[el], { 'background-image': 'none', 'background-color': colour || hex([...(strong.length ? strong : stops)].sort((a, b) => hard(b) - hard(a))[0] || rgba(x.m.pal.bg)) }];
  }

  const state = () => { const { m, els } = L.measure(), t = new Map(els.texts.map(t => [t.el, { r: contrast(t.col, t.bg), min: need(t) }])); return { m, els, t, wide: root.scrollWidth, cut: new Set(els.heads.filter(h => { const b = block(h.el), r = b.getBoundingClientRect(); return b.scrollWidth > b.clientWidth + 2 && b.clientWidth || r.right > innerWidth + 2; }).map(h => h.el)) }; };
  function harm(a, b) {
    if (b.wide > Math.max(a.wide, root.clientWidth) + 2 || [...b.cut].some(e => !a.cut.has(e))) return 'fit';
    for (const [el, n] of b.t) { const o = a.t.get(el); if (n.r < n.min && (!o || n.r < o.r - .1)) return 'read'; }
    return null;
  }
  const ORDER = ['gradients', 'hue', 'corners', 'button', 'shadows', 'headType', 'headWeight', 'headSize', 'align', 'caps'];
  function fix(taste, { accent = null } = {}) {
    undo();
    const calm = '*, *::before, *::after { transition: none !important }\n', first = state(), rows = L.compare(first.m, taste), kept = [], left = []; let css = '', now = first;
    const say = r => ({ key: r.key, habit: r.title, found: r.id === 'hue' ? r.got : L.T[r.id].title[r.got], fix: L.fixFor(r).text });
    const bad = rows.filter(r => !r.ok).sort((a, b) => ORDER.indexOf(a.id) - ORDER.indexOf(b.id));
    for (const r of bad) {
      const cur = L.compare(now.m, taste).find(x => x.key === r.key); if (cur?.ok) { kept.push(say(r)); continue; }
      const goal = r.target ? { ...r, ...r.target } : r, x = { m: now.m, els: now.els, accent, off: L.culprits(r, now.els), raw: f => [...new Set(now.els.heads.filter(f).flatMap(t => [block(t.el), t.el]))] };
      const parts = PLAN[r.id] && (r.id === 'hue' || goal.bin) && !(['corners', 'button', 'headWeight', 'headSize'].includes(r.id) && typeof goal.value !== 'number') ? PLAN[r.id](goal, x) : null;
      if (!parts || !parts.some(p => p[0].length)) { left.push({ ...say(r), why: WHY[r.id] || WHY.css }); continue; }
      const merged = new Map(); for (const [els, d] of parts) if (els.length) { const k = Object.entries(d).map(([p, v]) => `  ${p}: ${v} !important;`).join('\n'); merged.set(k, [...(merged.get(k) || []), ...els]); }
      const add = `/* ${L.fixFor(r).text} */\n` + [...merged].map(([d, els]) => [selectors(els), d]).filter(([s]) => s.length).map(([s, d]) => `${s.join(',\n')} {\n${d}\n}`).join('\n') + '\n';
      set(calm + css + add);
      const next = state(), after = L.compare(next.m, taste), before = L.compare(now.m, taste);
      const done = after.find(a => a.key === r.key)?.ok, rest = done ? 0 : L.culprits(r, next.els).length, most = !done && rest && rest <= x.off.length / 2;   // a few spots may have no safe selector
      const why = !done && !most ? 'still' : before.some(b => b.ok && !after.find(a => a.key === b.key)?.ok) ? 'broke' : harm(now, next);
      if (why) { left.push({ ...say(r), why: WHY[why] }); set(calm + css); } else { css += '\n' + add; now = next; kept.push(most ? { ...say(r), rest, of: x.off.length } : say(r)); }
    }
    css = css.trim() + (css ? '\n' : ''); css ? set(css) : undo();
    const end = L.compare(now.m, taste), good = list => list.filter(r => r.ok).length;
    return { css, before: good(rows), after: good(end), total: end.length, wasTotal: rows.length, rows: end, kept, left };
  }
  globalThis.LikenessPatch = { fix, undo, set, active: () => !!sheet };
})();
