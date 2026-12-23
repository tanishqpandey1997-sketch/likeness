/* Everything on this page that judges a design uses the extension's own files. */
{
  const L = Likeness, F = LikenessFace, M = LikenessMarks, { el, duo, issues, plural } = LikenessPanel, D = LikenessSamples, root = document.documentElement, $ = s => document.querySelector(s);
  const face = (b, o) => el('div', {}, F.create(b, o));
  const ICON = { love: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 16.5S3 12.4 3 7.600A3.600 3.600 0 0 1 10 6a3.600 3.600 0 0 1 7 1.600c0 4.800-7 8.900-7 8.900Z"/></svg>', hate: '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 5l10 10M15 5L5 15"/></svg>' };

  /* ---------- hero: a page and its portrait, side by side ---------- */
  {
    const NUM = { headType: x => x, corners: { sharp: 0, round: 28 }, button: { square: 0, pill: 1 } };
    const num = b => { const m = { ground: null, colour: null, headSize: null, headWeight: null, align: null, shadows: null, gradients: null, space: null, caps: null, hues: [b.hue], buttonPx: { square: 0, pill: 24 }[b.button] }; for (const k in NUM) m[k] = typeof NUM[k] === 'function' ? NUM[k](b[k]) : NUM[k][b[k]]; return m; };
    const YOU = { headType: 'serif', corners: 'sharp', button: 'square', hue: 'orange' }, START = { headType: 'sans', corners: 'round', button: 'pill', hue: 'purple' };
    const sites = [...Array(3)].map(() => ({ kind: 'love', m: num(YOU) })).concat([0, 1].map(() => ({ kind: 'hate', m: num(START) }))), t = L.learn(sites), you = F.ofTaste(sites, t);
    const OPT = [['Typeface', 'headType', [['sans', 'Sans'], ['serif', 'Serif']]], ['Corners', 'corners', [['sharp', 'Sharp'], ['round', 'Round']]], ['Buttons', 'button', [['square', 'Square'], ['pill', 'Pill']]], ['Colour', 'hue', [['orange', 'Orange'], ['purple', 'Purple']]]];
    let now = { ...START }; const mock = $('#mock'), d = duo('This page'), h = el('h2', { className: 't' }), p = el('p', { className: 'note' }), list = el('div'), btn = el('button', { type: 'button', className: 'go', onclick: () => { now = same() ? { ...START } : { ...YOU }; sync(); show(); } });
    const same = () => Object.keys(YOU).every(k => YOU[k] === now[k]);
    $('#live').append(d.node, h, p, btn, list);
    for (const [name, key, opts] of OPT) $('#controls').append(el('fieldset', {}, el('legend', { textContent: name }), el('div', { className: 'seg' }, ...opts.map(([v, t]) => el('label', {}, el('input', { type: 'radio', name: 'c-' + key, value: v, onchange: () => { now[key] = v; show(); } }), el('span', { textContent: t }))))));
    const sync = () => { for (const k in now) $(`[name="c-${k}"][value="${now[k]}"]`).checked = true; };
    function show() {
      const v = { mf: { sans: 'var(--font-geist)', serif: 'Charter, "Iowan Old Style", Georgia, serif' }[now.headType], mw: 500, mt: 'center', mi: 'center', mr: { sharp: '0px', round: '28px' }[now.corners], mb: { square: '0px', pill: '99px' }[now.button], ms: 'none', mc: { orange: '#b8480a', purple: '#8a4fe0' }[now.hue] };
      for (const k in v) mock.style.setProperty('--' + k, v[k]);
      let no = 0; const rows = L.compare(num(now), t).map(r => r.ok ? r : { ...r, no: ++no, fix: L.fixFor(r).text }), bad = rows.filter(r => !r.ok);
      d.set(you, 3, rows, 4); h.textContent = F.verdict(rows); p.textContent = `${rows.length - bad.length} of ${rows.length} habits match.`; btn.textContent = bad.length ? 'Fix everything' : 'Put it back'; btn.classList.toggle('alt', !bad.length);
      list.replaceChildren(...(bad.length ? [issues(rows, { point: d.point })] : []));
    }
    sync(); show();
  }

  /* ---------- the parts of a face ---------- */
  {
    const VAL = { headSize: ['small', 'big', 'huge'], headWeight: ['light', 'medium', 'bold'], headType: ['sans', 'serif', 'mono'], button: ['square', 'soft', 'pill'], corners: ['sharp', 'soft', 'round'], align: ['left', 'centre'], gradients: ['no', 'yes'], shadows: ['flat', 'raised'], ground: ['light', 'mid', 'dark'], colour: ['none', 'touch', 'lots'], space: ['airy', 'even', 'dense'], caps: ['no', 'yes'] };
    const now = { headSize: 'big', headWeight: 'medium', headType: 'sans', button: 'pill', corners: 'round', align: 'left', gradients: 'yes', shadows: 'flat', ground: 'light', colour: 'lots', space: 'even', caps: 'no', hue: 'blue' }, f = F.create(now, { label: 'A portrait you can change' }); $('#bigface').append(f);
    ['align', 'headWeight', 'headType', 'corners', 'button', 'colour'].forEach((id, i) => {
      const s = el('span', { textContent: L.T[id].title[now[id]] }), b = el('button', { type: 'button', className: 'part', onclick: () => { const v = VAL[id]; now[id] = v[(v.indexOf(now[id]) + 1) % v.length]; s.textContent = L.T[id].title[now[id]]; f.set(now); } }, el('b', { textContent: F.PART[id][0] }), s);
      $(i < 3 ? '#pa' : '#pb').append(b);
    });
  }

  /* ---------- try it ---------- */
  {
    const S = D.list, votes = {}, deck = $('#deck'), out = $('#result'), d = duo('This page'); let i = 0, checked = false, restyled = false;
    const sites = () => S.map((s, k) => ({ kind: votes[k], m: s.m })).filter(s => s.kind), n = k => Object.values(votes).filter(v => v === k).length;
    function drawDeck(focus) {
      const pick = (kind, text) => { const b = el('button', { type: 'button', onclick: () => vote(kind) }); b.innerHTML = ICON[kind]; b.append(text); b.setAttribute('aria-pressed', String(votes[i] === kind)); return b; };
      deck.replaceChildren(el('p', { className: 'count', textContent: `${Math.min(n('love'), 3)} of 3 loved, ${Math.min(n('hate'), 2)} of 2 turned down` }), el('div', { className: 'card' }, D.draw(S[i])), el('h3', { textContent: 'Would you make this?' }), el('div', { className: 'pick' }, pick('love', 'Love it'), pick('hate', 'Not me')),
        el('ul', { className: 'strip' }, ...S.map((s, k) => { const b = el('button', { type: 'button', onclick: () => { i = k; drawDeck(); deck.querySelectorAll('.strip button')[k].focus(); } }); b.setAttribute('aria-label', s.name + (votes[k] ? votes[k] === 'love' ? ', loved' : ', turned down' : '')); if (k === i) b.setAttribute('aria-current', 'true'); if (votes[k]) b.className = votes[k]; return el('li', {}, b); })));
      if (focus) deck.querySelector(`.pick button:nth-child(${focus === 'love' ? 1 : 2})`).focus({ preventScroll: true });
    }
    function vote(kind) {
      votes[i] = votes[i] === kind ? undefined : kind; if (!votes[i]) delete votes[i];
      if (votes[i]) for (let k = 1; k < S.length; k++) if (!votes[(i + k) % S.length]) { i = (i + k) % S.length; break; }
      if (checked) { M.clear(); checked = false; } drawDeck(kind); draw();
    }
    const undo = () => el('button', { type: 'button', className: 'go alt', textContent: 'Put the page back', onclick: () => { for (const a of [...root.attributes]) if (a.name.startsWith('data-')) root.removeAttribute(a.name); restyled = checked = false; M.clear(); draw(); } });
    function draw() {
      const s = sites(), t = L.learn(s), left = L.NEED - t.loves, ready = t.ready && left <= 0; d.set(F.ofTaste(s, t), ready ? 3 : Math.min(2, t.loves), null);
      if (!ready) return out.replaceChildren(d.node, el('h3', { textContent: left > 0 ? left === 3 ? 'Your portrait starts here' : `${left} more to finish your portrait` : 'I need a clearer pattern' }), el('p', { className: 'note', textContent: left > 0 ? 'It fills in with every design you love.' : 'Your picks are all quite different. Love one more, or turn a few down.' }));
      out.replaceChildren(d.node, el('h3', { textContent: 'This is your taste' }), el('p', { className: 'note', textContent: t.hates < 2 ? 'Turn down 2 designs for a sharper answer.' : 'Ready when you are.' }), el('button', { type: 'button', className: 'go', textContent: 'Check this page', onclick: () => { check(); if (innerWidth <= 1080) out.scrollIntoView({ block: 'start' }); } }), el('ul', { className: 'hab' }, ...t.habits.slice(0, 6).map(h => el('li', { textContent: h.title }))), el('button', { type: 'button', className: 'go alt', id: 'design', textContent: 'Save as DESIGN.md', onclick: () => { const href = URL.createObjectURL(new Blob([LikenessDesign.md(s.map((x, k) => ({ ...x, url: 'sample:' + k })), t)], { type: 'text/markdown' })); el('a', { href, download: 'DESIGN.md' }).click(); setTimeout(() => URL.revokeObjectURL(href), 1000); } }), ...(restyled ? [undo()] : []));
    }
    function check() {
      checked = true; M.clear(); const { m, els } = L.measure(), s = sites(), t = L.learn(s); let no = 0;
      const rows = L.compare(m, t).map(r => r.ok ? r : { ...r, no: ++no, fix: L.fixFor(r).text, els: L.culprits(r, els) }), drawn = M.show(rows.filter(r => !r.ok), { bar: true }), bad = rows.filter(r => !r.ok); for (const r of bad) r.places = drawn[r.no] || 0;
      d.set(F.ofTaste(s, t), 3, rows);
      out.replaceChildren(d.node, el('h3', { textContent: F.verdict(rows) }), el('p', { className: 'note', textContent: `${rows.length - bad.length} of ${plural(rows.length, 'habit')} match${rows.length === 1 ? 'es' : ''}.` + (rows.length < 3 ? " That's too few to be sure." : '') }),
        ...(bad.length ? [el('button', { type: 'button', className: 'go', textContent: 'Make this page look like me', onclick: () => restyle(bad) })] : []), ...(restyled ? [undo()] : []), ...(bad.length ? [issues(rows, { point: d.point, onpick: M.focus, sites: '' })] : []));
    }
    function restyle(bad) {
      restyled = true; M.clear();
      for (const r of bad) r.id === 'hue' ? root.dataset.hue = ['orange', 'pink', 'green', 'purple'].includes(r.instead) ? r.instead : 'orange' : root.setAttribute('data-' + r.id, r.target ? r.target.bin : r.bin);
      setTimeout(() => { document.body.getAnimations({ subtree: true }).forEach(a => a.effect.getTiming().iterations === Infinity || a.finish()); check(); $('#try').scrollIntoView({ block: 'start', behavior: 'instant' }); }, 460);
    }
    drawDeck(); draw();
  }

  /* ---------- pictures for the three steps ---------- */
  const ME = { headType: 'serif', headWeight: 'light', corners: 'sharp', button: 'square', align: 'left', hue: 'orange', colour: 'lots', headSize: 'big' };
  $('#s1').append(el('div', { className: 'shot' }, D.draw(D.list[0])), el('div', { className: 'yn' }, ...['love', 'hate'].map(k => { const b = el('i', { className: k }); b.innerHTML = ICON[k]; return b; })));
  $('#s2').append(face(ME), face({ ...ME, corners: 'round', button: 'pill', hue: 'purple' }));
}
